import { nav } from "@/lib/site";
import { SITE_BASE_URL } from "@/lib/site-url";

export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/api/"],
      },
      // Crawlers that take a lot and bring no visitors. Google and Bing are not on the list.
      {
        userAgent: ["Bytespider", "AhrefsBot", "SemrushBot", "MJ12bot", "DotBot", "BLEXBot", "PetalBot", "DataForSeoBot"],
        disallow: "/",
      },
    ],
    sitemap: `${SITE_BASE_URL}/sitemap.xml`,
  };
}
