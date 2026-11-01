// Sentry en el navegador: los errores que le pasan al alumno en su pantalla. Los avisos van por /monitoring (la propia
// web) para que la CSP no cambie y los bloqueadores de anuncios no los paren.
import * as Sentry from "@sentry/nextjs";
import { opcionesSentry } from "@/lib/sentry";

Sentry.init({ ...opcionesSentry, environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? "local" });
