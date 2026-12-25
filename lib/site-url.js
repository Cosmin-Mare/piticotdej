const CANONICAL_URL = "https://www.piticotdej.ro";

/**
 * Origin for canonical tags, the sitemap, robots.txt and JSON-LD. It has to be the
 * www host: piticotdej.ro redirects there, so the bare domain in
 * NEXT_PUBLIC_SITE_URL would send Google through a redirect for every page.
 */
function resolveSiteUrl() {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
  if (!configured || /^https?:\/\/piticotdej\.ro$/i.test(configured)) return CANONICAL_URL;
  return configured;
}

export const SITE_BASE_URL = resolveSiteUrl();
