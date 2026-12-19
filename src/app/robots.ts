import type { MetadataRoute } from "next";
import { headers } from "next/headers";

// Vitrine (www.iziflotte.com) : indexable. Application (app.iziflotte.com) : pages privées, non indexées.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const hote = ((await headers()).get("host") ?? "").toLowerCase();
  if (hote === "www.iziflotte.com" || hote === "iziflotte.com") {
    return { rules: { userAgent: "*", allow: "/" }, sitemap: "https://www.iziflotte.com/sitemap.xml" };
  }
  return { rules: { userAgent: "*", allow: ["/connexion", "/inscription"], disallow: "/" } };
}
