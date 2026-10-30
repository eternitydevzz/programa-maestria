// Códigos de verificación de 6 cifras: se generan con crypto.randomInt y se guardan solo como HMAC (nunca en claro).
import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { entorno } from "@/lib/entorno";

export const CADUCA_MIN = 15;
export const MAX_INTENTOS = 5;

export const generarCodigo = (): string => String(randomInt(0, 1_000_000)).padStart(6, "0");

// El id de la solicitud entra en el hash: el mismo código en otra solicitud no vale
export const hashCodigo = (solicitudId: string, codigo: string): string =>
  createHmac("sha256", entorno().CODIGO_SECRETO).update(`${solicitudId}:${codigo}`).digest("hex");

export function codigoCorrecto(hashGuardado: string | null, solicitudId: string, codigo: string): boolean {
  if (!hashGuardado) return false;
  const a = Buffer.from(hashGuardado, "hex");
  const b = Buffer.from(hashCodigo(solicitudId, codigo), "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
