import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "IziFlotte",
    short_name: "IziFlotte",
    description: "Votre flotte, toujours en règle.",
    lang: "fr",
    start_url: "/",
    display: "standalone",
    background_color: "#F6F5F3",
    theme_color: "#F2600C",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
