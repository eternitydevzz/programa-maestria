// Cliente de Stripe (solo servidor). La versión de API queda fijada a la del paquete instalado (2026-10-28.endive),
// así un cambio de la cuenta no cambia la forma de los eventos sin que lo sepamos.
import "server-only";
import Stripe from "stripe";
import { entorno } from "@/lib/entorno";
import { clienteAdmin } from "@/lib/supabase/admin";
import type { OpcionPago } from "@/lib/pagos/precios";

export const API_STRIPE = "2026-10-28.endive";

let cliente: Stripe | null = null;

export function stripe(): Stripe {
  if (cliente) return cliente;
  const { STRIPE_SECRET_KEY, STRIPE_API_BASE } = entorno();
  if (!STRIPE_SECRET_KEY) throw new Error("Falta STRIPE_SECRET_KEY");
  const mock = STRIPE_API_BASE ? new URL(STRIPE_API_BASE) : null;
  cliente = new Stripe(STRIPE_SECRET_KEY, {
    apiVersion: API_STRIPE as Stripe.LatestApiVersion,
    maxNetworkRetries: 2,
    timeout: 10_000,
    ...(mock ? { host: mock.hostname, port: Number(mock.port), protocol: mock.protocol.replace(":", "") as "http" | "https" } : {}),
  });
  return cliente;
}

// ¿Este despliegue trabaja con dinero real? Lo dice la clave: así un evento de prueba nunca da acceso real
export const esReal = (): boolean => Boolean(entorno().STRIPE_SECRET_KEY?.startsWith("sk_live_"));

// IDs de los precios de Stripe (ajustes.precios.prueba / .real): se cambian sin desplegar
export async function idPrecio(opcion: OpcionPago): Promise<string | null> {
  const { data } = await clienteAdmin().from("ajustes").select("valor").eq("clave", "precios").maybeSingle();
  const tabla = (data?.valor as Record<string, Record<string, string | null>> | undefined)?.[esReal() ? "real" : "prueba"];
  return tabla?.[opcion] ?? null;
}
