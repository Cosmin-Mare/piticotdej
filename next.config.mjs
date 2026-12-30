import path from "node:path";

// Uploaded photos live in the site's own Firebase Storage bucket. The image service may fetch nothing else.
const storageBucket =
  process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "piticotdej.firebasestorage.app";

/** Set only on Firebase App Hosting (apphosting.yaml). */
const pageCacheBucket = process.env.PAGE_CACHE_BUCKET;

/**
 * Pages everybody sees the same way. Next.js would let Google's CDN keep them for a day, and nothing can clear that CDN
 * after an edit in the admin panel. So it keeps them for a minute and then asks the server, which has the finished page
 * in the shared cache (cache-handler.cjs).
 */
const PUBLIC_PAGES = [
  "/",
  "/:page(activitati|anunturi|conducere|contact|despre|documente|echipa|galerie|gdpr|inscrieri|program|proiecte)",
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(pageCacheBucket
    ? { cacheHandler: path.join(import.meta.dirname, "cache-handler.cjs"), cacheMaxMemorySize: 0 }
    : {}),
  async headers() {
    return [
      // The panel is only for people who signed in: no CDN may keep a copy. The second header tells App Hosting that
      // proxy.js has to run for every request here.
      {
        source: "/admin/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "x-fah-middleware", value: "true" },
        ],
      },
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
      ...(pageCacheBucket
        ? PUBLIC_PAGES.map((source) => ({
            source,
            headers: [{ key: "Cache-Control", value: "public, max-age=0, s-maxage=60, stale-while-revalidate=300" }],
          }))
        : []),
    ];
  },
  reactStrictMode: true,
  serverExternalPackages: ["firebase-admin"],
  // This folder is the whole project, even when a parent folder has its own package-lock.json.
  turbopack: { root: import.meta.dirname },
  outputFileTracingRoot: import.meta.dirname,
  images: {
    // App Hosting turns the smaller photos off unless this is written down.
    unoptimized: false,
    formats: ["image/avif", "image/webp"],
    // Prefer sizes that match real display widths on this marketing site.
    deviceSizes: [640, 750, 828, 1080, 1200],
    imageSizes: [32, 48, 64, 96, 128, 256, 384],
    // Every photo on the site is requested at quality 70; anything else is refused.
    qualities: [70],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "storage.googleapis.com",
        pathname: `/${storageBucket}/**`,
      },
      {
        protocol: "https",
        hostname: "firebasestorage.googleapis.com",
        pathname: `/v0/b/${storageBucket}/o/**`,
      },
    ],
  },
};

export default nextConfig;
