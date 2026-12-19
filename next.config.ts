import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Version du déploiement (commit sur Vercel) : sert à renouveler le service worker à chaque mise en ligne.
  env: { NEXT_PUBLIC_VERSION: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ?? "dev" },
  // Photos compressées (≈ 250 Ko) envoyées par les formulaires : marge confortable.
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
};

nextConfig.headers = async () => [
  { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }, { key: "Service-Worker-Allowed", value: "/" }] },
];

export default nextConfig;
