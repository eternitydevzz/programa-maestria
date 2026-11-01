// Variables de entorno validadas con Zod: si falta alguna, falla al arrancar (mejor que a mitad de un pago).
import "server-only";
import { z } from "zod";

const esquema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
  SUPABASE_SECRET_KEY: z.string().min(20),
  SITE_URL: z.url(),
  CODIGO_SECRETO: z.string().length(64),
  ADMIN_EMAIL: z.email(),
  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM: z.string().default("Código Maestria <info@codigomaestria.com>"),
  RESEND_REPLY_TO: z.email().optional(), // academy solo envía: aquí llegan las respuestas de los alumnos
  RESEND_WEBHOOK_SECRET: z.string().startsWith("whsec_").optional(), // rebotes y spam (/api/webhooks/resend)
  // Stripe (Fase 1B). sk_test_ en la URL de prueba y en local, sk_live_ solo en producción
  STRIPE_SECRET_KEY: z.string().startsWith("sk_").optional(),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith("whsec_").optional(),
  STRIPE_API_BASE: z.url().optional(),   // solo local: stripe-mock (http://127.0.0.1:12111)
  CRON_SECRET: z.string().min(16).optional(),
  GHL_WEBHOOK_URL: z.url().optional(), // cron «ghl»: alta y cambios de acceso. Sin ella no se envía nada
  // Bunny Stream (Fase C). Sin ellas, la clase enseña «Vídeo pendiente» y el panel no deja subir
  BUNNY_LIBRARY_ID: z.string().regex(/^\d+$/).optional(),
  BUNNY_API_KEY: z.string().min(20).optional(),
  BUNNY_TOKEN_KEY: z.string().min(20).optional(),
  BUNNY_CDN_HOSTNAME: z.string().optional(),
});

export type Entorno = z.infer<typeof esquema>;

let cache: Entorno | null = null;

export function entorno(): Entorno {
  if (cache) return cache;
  const r = esquema.safeParse(process.env);
  if (!r.success) {
    const faltan = r.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Variables de entorno que faltan o no son válidas: ${faltan}`);
  }
  cache = r.data;
  return cache;
}
