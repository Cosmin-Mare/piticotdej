"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requireEditorSession } from "@/lib/server-auth";

const PUBLIC_PATHS = [
  "/",
  "/despre",
  "/activitati",
  "/proiecte",
  "/program",
  "/inscrieri",
  "/galerie",
  "/documente",
  "/anunturi",
  "/echipa",
  "/conducere",
  "/contact",
  "/gdpr",
];

export async function revalidateSitePages() {
  await requireEditorSession();

  revalidateTag("site-config");

  for (const p of PUBLIC_PATHS) {
    revalidatePath(p);
  }
  revalidatePath("/", "layout");
}
