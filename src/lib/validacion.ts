// Esquemas Zod y utilidades comunes (sin dependencias de servidor: se prueban con Vitest).
import { z } from "zod";

export type Resultado<T = undefined> = { ok: true; datos: T } | { ok: false; error: { codigo: string; mensaje: string } };
export const fallo = (codigo: string, mensaje: string): Resultado<never> => ({ ok: false, error: { codigo, mensaje } });

// WhatsApp opcional en formato internacional (+34 600 000 000 → +34600000000)
export const whatsapp = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s().-]/g, ""))
  .refine((v) => v === "" || /^\+[1-9]\d{6,14}$/.test(v), "Escribe el WhatsApp con el prefijo del país, por ejemplo +34 600 000 000")
  .transform((v) => (v === "" ? null : v));

export const nombre = z.string().trim().min(2, "Escribe tu nombre y apellido").max(80, "El nombre es demasiado largo");
export const email = z.string().trim().toLowerCase().pipe(z.email("Escribe un email válido")).pipe(z.string().max(200));
// Perfil → cambiar el email: válido y distinto del que ya tiene
export const emailNuevo = (actual: string) => email.refine((e) => e !== actual.trim().toLowerCase(), "Ese ya es tu email.");
export const codigo6 = z.string().trim().regex(/^\d{6}$/, "El código tiene 6 cifras");
export const clave = z.string().min(10, "La contraseña necesita al menos 10 caracteres").max(200);

// Enlaces que pega el alumno (entregables, §16): solo https://, para que nada como javascript: se ejecute al
// abrirlo el revisor. Se usa en la Fase 4.
export const enlaceHttps = z
  .string()
  .trim()
  .max(2000, "El enlace es demasiado largo")
  .refine((v) => {
    try {
      const u = new URL(v);
      return u.protocol === "https:" && u.hostname.includes(".");
    } catch {
      return false;
    }
  }, "Pega un enlace que empiece por https://");

// Cuentas de prueba: el email lleva @test (test.dev, test.com…) o un alias «+prueba» de un buzón real
// (info+prueba@…: Supabase sí puede mandarle la invitación; Cristian, 1 nov). Se borran todas antes del lanzamiento (C4)
export const esCorreoDePrueba = (correo: string): boolean => /@test\b/i.test(correo) || /\+prueba[^@]*@/i.test(correo);

// Antibots copiados de la Biblioteca: campo trampa vacío y un tiempo mínimo rellenando el formulario
export const TIEMPO_MINIMO_MS = 3000;
export function pareceBot(trampa: unknown, abiertoEn: unknown, ahora = Date.now()): boolean {
  if (typeof trampa === "string" && trampa.length > 0) return true;
  const t = Number(abiertoEn);
  return !Number.isFinite(t) || ahora - t < TIEMPO_MINIMO_MS || ahora - t > 1000 * 60 * 60 * 24;
}
