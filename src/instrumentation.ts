// Sentry en el servidor (Node.js y Edge): avisa de los errores de las páginas, las rutas de la API y las acciones.
import * as Sentry from "@sentry/nextjs";
import { opcionesSentry } from "@/lib/sentry";

export function register() {
  Sentry.init({ ...opcionesSentry, environment: process.env.VERCEL_ENV ?? "local" });
}

// Next llama a esto con cada error del servidor (páginas, rutas y acciones), también los que se ven en error.tsx
export const onRequestError = Sentry.captureRequestError;
