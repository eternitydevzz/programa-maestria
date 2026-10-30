// «Gestionar pago» (Perfil): abre el portal de Stripe (tarjeta, facturas, cambiar mensual/anual, cancelar al final)
import { usuarioActual } from "@/lib/dal";
import { entorno } from "@/lib/entorno";
import { mismoOrigen } from "@/lib/pagos/origen";
import { stripe } from "@/lib/stripe/cliente";
import { clienteAdmin } from "@/lib/supabase/admin";

export async function POST(req: Request): Promise<Response> {
  if (!mismoOrigen(req)) return Response.json({ ok: false, error: { codigo: "origen", mensaje: "Petición no permitida." } }, { status: 403 });
  const yo = await usuarioActual();
  if (!yo) return Response.json({ ok: false, error: { codigo: "sin_sesion", mensaje: "Inicia sesión." } }, { status: 401 });
  const { data } = await clienteAdmin().from("perfiles").select("stripe_customer_id").eq("id", yo.id).single();
  if (!data?.stripe_customer_id) return Response.json({ ok: false, error: { codigo: "sin_pagos", mensaje: "Todavía no tienes pagos con tarjeta." } }, { status: 404 });
  const sesion = await stripe().billingPortal.sessions.create({ customer: data.stripe_customer_id, return_url: `${entorno().SITE_URL}/perfil` });
  return Response.json({ ok: true, datos: { url: sesion.url } });
}
