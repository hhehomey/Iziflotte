import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: "https://www.iziflotte.com/", changeFrequency: "monthly", priority: 1 },
    { url: "https://www.iziflotte.com/confidentialite", changeFrequency: "yearly", priority: 0.3 },
    { url: "https://www.iziflotte.com/mentions-legales", changeFrequency: "yearly", priority: 0.3 },
  ];
}
