import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Photos compressées (≈ 250 Ko) envoyées par les formulaires : marge confortable.
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
};

export default nextConfig;
