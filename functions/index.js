const { onDocumentUpdated, onDocumentDeleted } = require("firebase-functions/v2/firestore");
const { onObjectFinalized } = require("firebase-functions/v2/storage");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { setGlobalOptions } = require("firebase-functions/v2/options");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { getStorage } = require("firebase-admin/storage");
const sharp = require("sharp");
const { randomUUID } = require("crypto");
const { setTimeout: sleep } = require("timers/promises");
const { runFirestoreBackup } = require("./backup");

// At most 20 instances per function. Without this, a deploy resets the limit to Google's default.
setGlobalOptions({ maxInstances: 20 });

initializeApp();
const db = getFirestore();
const bucket = getStorage().bucket();

const VERSIONED_COLLECTIONS = [
  "site_settings",
  "continut_pagini",
  "anunturi",
  "membri_echipa",
  "membri_consiliu",
  "galerie_poze",
  "documente",
  "grupe",
  "program_zilnic",
  "testimoniale",
];

const COLLECTION_IMAGE_FIELD = {
  anunturi: "imagine_url",
  membri_echipa: "poza_url",
  membri_consiliu: "poza_url",
  galerie_poze: "url",
};

const IMAGE_WIDTHS = [400, 800, 1200];

// Photo formats sharp may open: JPEG, PNG and WebP. The admin page converts every photo to JPEG.
sharp.block({ operation: ["VipsForeignLoad"] });
sharp.unblock({
  operation: ["VipsForeignLoadJpegBuffer", "VipsForeignLoadPngBuffer", "VipsForeignLoadWebpBuffer"],
});

function firebaseDownloadUrl(bucketName, filePath, token) {
  return `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodeURIComponent(filePath)}?alt=media&token=${token}`;
}

/** Names of the files an upload leaves in uploads/<collection>/<docId>/. */
function uploadedFileNames(collection) {
  if (COLLECTION_IMAGE_FIELD[collection]) {
    return ["original.jpg", ...IMAGE_WIDTHS.map((width) => `${width}.webp`)];
  }
  return collection === "documente" ? ["document.pdf"] : [];
}

/** Deletes a file if it is there. The storage library does not repeat a failed delete, so this tries three times. */
async function deleteFile(file) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await file.delete({ ignoreNotFound: true });
      return;
    } catch (err) {
      if (attempt === 3) throw err;
      await sleep(attempt * 1000);
    }
  }
}

/** Removes a record's photo, in all sizes, or its PDF. */
async function deleteUploads(collection, docId) {
  const files = uploadedFileNames(collection).map((name) =>
    bucket.file(`uploads/${collection}/${docId}/${name}`)
  );
  const results = await Promise.allSettled(files.map((file) => deleteFile(file)));

  const failed = results.flatMap((result, i) =>
    result.status === "rejected" ? [`${files[i].name} (${result.reason.message})`] : []
  );
  if (failed.length > 0) throw new Error(`Could not remove ${failed.join(", ")}`);
}

function makeUpdateHandler(collection) {
  return onDocumentUpdated(`${collection}/{docId}`, async (event) => {
    const before = event.data.before.data();
    if (!before || Object.keys(before).length === 0) return;

    const { docId } = event.params;
    await db
      .collection(collection)
      .doc(docId)
      .collection("versions")
      .add({
        ...before,
        _versionMeta: {
          savedAt: FieldValue.serverTimestamp(),
          trigger: "update",
          savedBy: before.updatedBy || null,
        },
      });
  });
}

function makeDeleteHandler(collection) {
  return onDocumentDeleted(`${collection}/{docId}`, async (event) => {
    const deleted = event.data.data();
    if (!deleted) return;

    const { docId } = event.params;
    await db
      .collection(collection)
      .doc(docId)
      .collection("versions")
      .add({
        ...deleted,
        _versionMeta: {
          savedAt: FieldValue.serverTimestamp(),
          trigger: "delete",
          savedBy: deleted.updatedBy || null,
        },
      });

    // This event can arrive late. If the record exists again by then, its files must stay.
    const current = await db.collection(collection).doc(docId).get();
    if (!current.exists) await deleteUploads(collection, docId);
  });
}

for (const collection of VERSIONED_COLLECTIONS) {
  exports[`versionOnUpdate_${collection}`] = makeUpdateHandler(collection);
  exports[`versionOnDelete_${collection}`] = makeDeleteHandler(collection);
}

/**
 * On original.jpg upload: convert to WebP at 400/800/1200px, update Firestore URL field.
 * If the record was deleted in the meantime, remove the files instead.
 * Memory climbs as one instance handles more photos: about 330 MiB after 30 in a row on the live site.
 * The default 256 MiB is too little.
 */
exports.processUploadedImage = onObjectFinalized({ memory: "512MiB" }, async (event) => {
  const filePath = event.data.name;
  const contentType = event.data.contentType || "";

  const match = filePath.match(/^uploads\/([^/]+)\/([^/]+)\/original\.jpg$/);
  if (!match || !contentType.startsWith("image/")) return;

  const [, collection, docId] = match;
  const imageField = COLLECTION_IMAGE_FIELD[collection];
  if (!imageField) {
    console.warn(`No image field mapped for collection: ${collection}`);
    return;
  }

  const file = bucket.file(filePath);
  let buffer;
  try {
    [buffer] = await file.download();
  } catch (err) {
    if (err.code !== 404) throw err;
    console.warn(`Nothing to convert, ${filePath} is gone`);
    return;
  }
  const sharedToken = randomUUID();

  const uploads = IMAGE_WIDTHS.map(async (width) => {
    const webpPath = `uploads/${collection}/${docId}/${width}.webp`;
    const webpBuffer = await sharp(buffer)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();

    const webpFile = bucket.file(webpPath);
    await webpFile.save(webpBuffer, {
      metadata: {
        contentType: "image/webp",
        cacheControl: "public, max-age=31536000",
        metadata: {
          firebaseStorageDownloadTokens: sharedToken,
        },
      },
    });

    return {
      width,
      url: firebaseDownloadUrl(bucket.name, webpPath, sharedToken),
    };
  });

  const results = await Promise.all(uploads);
  const primary = results.find((r) => r.width === 800) || results[results.length - 1];
  const publicUrl = primary.url;

  const docRef = db.collection(collection).doc(docId);
  const snap = await docRef.get();
  const updatedBy = snap.data()?.updatedBy || "system";

  try {
    // Unlike set(), update() never creates the record.
    await docRef.update({
      [imageField]: publicUrl,
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy,
    });
  } catch (err) {
    if (err.code !== 5) throw err; // 5: no such record
    await deleteUploads(collection, docId);
    console.log(`Removed the photo of deleted record ${collection}/${docId}`);
    return;
  }

  try {
    await file.delete();
  } catch (err) {
    console.warn(`Could not delete original ${filePath}:`, err.message);
  }

  console.log(`Processed image for ${collection}/${docId} → ${publicUrl}`);
});

/**
 * Nightly Firestore backup to private Cloud Storage bucket.
 * Schedule: 03:00 Europe/Bucharest daily.
 *
 * Create bucket first: npm run setup:backup-bucket
 * Override bucket: set BACKUP_BUCKET env on the function.
 */
exports.nightlyFirestoreBackup = onSchedule(
  {
    schedule: "0 3 * * *",
    timeZone: "Europe/Bucharest",
    memory: "512MiB",
    timeoutSeconds: 540,
  },
  async () => {
    const projectId = process.env.GCLOUD_PROJECT;
    const bucketName = process.env.BACKUP_BUCKET || `${projectId}-firestore-backups`;
    const backupBucket = getStorage().bucket(bucketName);

    try {
      await runFirestoreBackup(db, backupBucket);
    } catch (err) {
      console.error("Firestore backup failed:", err);
      throw err;
    }
  }
);
