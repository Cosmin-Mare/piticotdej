/** Returns true for empty values or valid https URLs (max 2048 chars). */
export function isSafeHttpsUrl(url) {
  if (!url || typeof url !== "string") return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length > 2048) return false;
  try {
    const u = new URL(trimmed);
    return u.protocol === "https:";
  } catch {
    return false;
  }
}

/** Google Maps embed iframe src only: /maps/embed?pb=… or /maps?q=…&output=embed. */
export function isSafeMapsEmbedUrl(url) {
  if (!url || typeof url !== "string") return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length > 2048) return false;
  try {
    const u = new URL(trimmed);
    if (u.protocol !== "https:") return false;
    const host = u.hostname.replace(/^www\./, "");
    if (host !== "google.com") return false;
    return (
      u.pathname.startsWith("/maps/embed")
      || (u.pathname === "/maps" && u.searchParams.get("output") === "embed")
    );
  } catch {
    return false;
  }
}

export function sanitizeHttpsUrl(url) {
  if (!url) return "";
  const trimmed = String(url).trim();
  return isSafeHttpsUrl(trimmed) ? trimmed : "";
}

export function sanitizeMapsEmbedUrl(url) {
  if (!url) return "";
  const trimmed = String(url).trim();
  return isSafeMapsEmbedUrl(trimmed) ? trimmed : "";
}

/** TipTap / rich-text link href — http or https only. */
export function isSafeLinkHref(href) {
  if (!href || typeof href !== "string") return false;
  const trimmed = href.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  try {
    const u = new URL(trimmed);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}
