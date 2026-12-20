import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Version du déploiement (commit sur Vercel) : sert à renouveler le service worker à chaque mise en ligne.
  env: { NEXT_PUBLIC_VERSION: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ?? "dev" },
  // Photos compressées (≈ 250 Ko) envoyées par les formulaires : marge confortable.
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
};

// En-têtes de sécurité sur toutes les pages : pas d'affichage dans un cadre d'un autre site, pas de devinette
// de type de fichier, adresse de provenance limitée, HTTPS imposé, caméra seulement pour ce site.
const SECURITE = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

nextConfig.poweredByHeader = false;
nextConfig.headers = async () => [
  { source: "/:chemin*", headers: SECURITE },
  { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }, { key: "Service-Worker-Allowed", value: "/" }] },
];

export default nextConfig;
