// Webhook de Stripe (plan técnico §8.1): verifica la firma sobre el cuerpo crudo y aplica el evento una sola vez.
// Si algo falla responde 500 para que Stripe reintente.
import type Stripe from "stripe";
import { entorno } from "@/lib/entorno";
import { procesarEvento } from "@/lib/pagos/webhook";
import { stripe } from "@/lib/stripe/cliente";

export const maxDuration = 60;

export async function POST(req: Request): Promise<Response> {
  const secreto = entorno().STRIPE_WEBHOOK_SECRET;
  const firma = req.headers.get("stripe-signature");
  if (!secreto || !firma) return Response.json({ ok: false, error: { codigo: "sin_firma", mensaje: "Falta la firma." } }, { status: 400 });

  let evento: Stripe.Event;
  try {
    evento = stripe().webhooks.constructEvent(await req.text(), firma, secreto);
  } catch {
    return Response.json({ ok: false, error: { codigo: "firma", mensaje: "Firma no válida." } }, { status: 400 });
  }

  const inicio = Date.now();
  try {
    const r = await procesarEvento(evento);
    console.info(JSON.stringify({ ruta: "webhooks/stripe", evento: evento.type, id: evento.id, resultado: r.resultado, motivo: r.motivo, ms: Date.now() - inicio }));
    return Response.json({ ok: true, datos: r });
  } catch (e) {
    console.error(JSON.stringify({ ruta: "webhooks/stripe", evento: evento.type, id: evento.id, resultado: "error", error: (e as Error).message, ms: Date.now() - inicio }));
    return Response.json({ ok: false, error: { codigo: "error", mensaje: "No se pudo aplicar el evento." } }, { status: 500 });
  }
}
