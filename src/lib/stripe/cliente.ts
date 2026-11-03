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

// Al confirmar un email nuevo (Cristian, 3 nov): el cliente de Stripe del alumno pasa a tener ese email (recibos y portal).
// Sin cliente de Stripe o sin clave, nada. Si Stripe falla, se registra y sigue: el cambio de email ya está hecho.
export async function emailAStripe(perfilId: string, email: string): Promise<"sin_cliente" | "actualizado" | "error"> {
  if (!entorno().STRIPE_SECRET_KEY) return "sin_cliente";
  const { data } = await clienteAdmin().from("perfiles").select("stripe_customer_id").eq("id", perfilId).maybeSingle();
  const id = (data?.stripe_customer_id as string | null | undefined) ?? null;
  if (!id) return "sin_cliente";
  try {
    await stripe().customers.update(id, { email });
    return "actualizado";
  } catch (e) {
    console.error(JSON.stringify({ ruta: "stripe/email", perfil: perfilId, resultado: "error", error: e instanceof Error ? e.message : String(e) }));
    return "error";
  }
}
