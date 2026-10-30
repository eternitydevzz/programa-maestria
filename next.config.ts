import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // La foto de perfil puede pesar hasta 5 MB (el límite de verdad lo pone prepararFoto en el servidor)
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
};

export default nextConfig;
