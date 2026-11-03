// Webhook de Resend (Fase C): Resend firma con Svix (resend.com/docs/webhooks/verify-webhooks-requests). La firma es
// HMAC-SHA256 de «id.timestamp.cuerpo» con el secreto (la parte después de whsec_, en base64), y la cabecera
// svix-signature trae una o más «v1,<base64>» separadas por espacios (docs.svix.com/receiving/verifying-payloads/how-manual).
// Solo cuentan el rebote fijo y el spam (Cristian, 1 nov): la cola deja de escribir a esa dirección (enviar.ts).
import { createHmac, timingSafeEqual } from "node:crypto";

const TOLERANCIA_MS = 5 * 60_000;

type Firma = { secreto: string; cuerpo: string; id: string; timestamp: string; firma: string; ahora?: number };

export function firmaResendValida({ secreto, cuerpo, id, timestamp, firma, ahora = Date.now() }: Firma): boolean {
  if (!id || !/^\d+$/.test(timestamp) || !secreto.startsWith("whsec_")) return false;
  // Un envío viejo (o del futuro) se rechaza aunque la firma esté bien: así no se puede repetir uno capturado
  if (Math.abs(ahora - Number(timestamp) * 1000) > TOLERANCIA_MS) return false;
  const esperada = createHmac("sha256", Buffer.from(secreto.slice("whsec_".length), "base64"))
    .update(`${id}.${timestamp}.${cuerpo}`)
    .digest();
  return firma.split(" ").some((parte) => {
    const [version, valor] = parte.split(",");
    if (version !== "v1" || !valor) return false;
    const recibida = Buffer.from(valor, "base64");
    return recibida.length === esperada.length && timingSafeEqual(recibida, esperada);
  });
}

type Evento = { type?: unknown; data?: { from?: unknown; to?: unknown; bounce?: { type?: unknown } } } | null | undefined;

// El dominio de un remitente («Código Maestria <info@academy.codigomaestria.com>» → academy.codigomaestria.com)
export const dominioDe = (remitente: string): string => remitente.match(/@([^\s>]+)/)?.[1]?.toLowerCase() ?? "";

// Las direcciones que hay que marcar como «rebota» según el evento (vacío si no toca). La cuenta de Resend la comparten
// otras apps de eternity y el webhook recibe sus eventos: solo cuentan los emails enviados desde nuestro dominio
// (el 2 nov, un rebote de un email de otra app marcó al admin) (Cristian, 3 nov)
export function emailsQueRebotan(evento: Evento, dominio: string): string[] {
  if (!evento || !Array.isArray(evento.data?.to)) return [];
  if (!dominio || typeof evento.data?.from !== "string" || dominioDe(evento.data.from) !== dominio.toLowerCase()) return [];
  const fijo = evento.type === "email.bounced" && evento.data?.bounce?.type === "Permanent";
  if (!fijo && evento.type !== "email.complained") return [];
  return evento.data.to.filter((x): x is string => typeof x === "string").map((x) => x.trim().toLowerCase());
}
