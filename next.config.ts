import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // El PDF de los certificados lee las fuentes y el logo del disco: que viajen con la función en Vercel (Fase 8)
  outputFileTracingIncludes: { "/api/certificados/**": ["./src/lib/niveles/fuentes/*.ttf", "./public/marca/logo.png"] },
  // La foto de perfil puede pesar hasta 5 MB (el límite de verdad lo pone prepararFoto en el servidor)
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
};

export default nextConfig;
