/**
 * Public pages fall back to a daily rebuild. A CMS save still refreshes them immediately through revalidatePath / revalidateTag.
 * Keep in step with `revalidate` in app/(site)/layout.js, which has to be a plain number.
 */
export const REVALIDATE = 86400;
