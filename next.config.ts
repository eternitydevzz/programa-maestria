import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

// Cabeceras de seguridad (Fase 9, plan técnico §9 y §16). CSP sin nonces (guía de Next «Without Nonces»): con Cache
// Components las páginas tienen partes estáticas y un nonce obligaría a pintarlas en cada petición. Por eso script-src
// lleva 'unsafe-inline' (los scripts en línea de Next y el del tema). Lo de fuera, solo lo que de verdad se usa:
// - Supabase: portadas (img), subida directa de archivos del panel (connect) y PDF de la Biblioteca (redirección).
// - YouTube: miniaturas de las clases en vídeo de la Biblioteca (img).
// - GHL: el iframe de la agenda (frame) y su script (link.msgsndr.com).
// - Bunny Stream: el reproductor (frame) y su CDN (img), en la Fase C.
// frame-ancestors 'self' (y X-Frame-Options SAMEORIGIN, no DENY): la vista previa del editor es un iframe de la app.
// En local Supabase va por http y Next necesita eval y el WebSocket de HMR: upgrade-insecure-requests y HSTS solo
// en producción.
const produccion = process.env.NODE_ENV === "production";
const supabase = (() => {
  try {
    return new URL(process.env.SUPABASE_URL ?? "").origin;
  } catch {
    return "";
  }
})();

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${produccion ? "" : " 'unsafe-eval'"} https://link.msgsndr.com`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' blob: data: ${supabase} https://i.ytimg.com https://*.b-cdn.net`,
  "font-src 'self'",
  `connect-src 'self' ${supabase} https://video.bunnycdn.com${produccion ? "" : " ws: wss:"}`, // Bunny: subida TUS desde el panel
  "media-src 'self' blob:",
  "frame-src 'self' https://iframe.mediadelivery.net https://api.leadconnectorhq.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  ...(produccion ? ["upgrade-insecure-requests"] : []),
].join("; ");

const cabeceras = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  ...(produccion ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }] : []),
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // El PDF de los certificados lee las fuentes y el logo del disco: que viajen con la función en Vercel (Fase 8)
  // y la guía común de los Sistemas (leerGuiaComun lee data/guias/_comun.json con readFile: el build no lo ve solo; L3.6)
  outputFileTracingIncludes: {
    "/api/certificados/**": ["./src/lib/niveles/fuentes/*.ttf", "./public/marca/logo.png", "./src/lib/niveles/certificado-fondo.jpg"],
    "/api/contratos/**": ["./src/lib/niveles/fuentes/*.ttf"],
    "/sistemas/**": ["./data/guias/*.json"],
  },
  // La foto de perfil puede pesar hasta 5 MB (el límite de verdad lo pone prepararFoto en el servidor)
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: cabeceras }];
  },
};

// Sentry: sube los source maps (para ver la línea exacta del error) solo si hay SENTRY_AUTH_TOKEN, y los borra del
// build después. Los avisos del navegador entran por /monitoring (fuera del proxy, ver su matcher).
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  tunnelRoute: "/monitoring",
  suppressOnRouterTransitionStartWarning: true, // ese aviso es para las trazas de navegación, que están apagadas
  widenClientFileUpload: true,
  silent: !process.env.CI,
  telemetry: false,
});
