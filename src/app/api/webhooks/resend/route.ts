// Webhook de Resend (Fase C): verifica la firma Svix sobre el cuerpo crudo y, si es un rebote fijo o un «es spam»,
// marca email_rebota en los perfiles de esas direcciones (la cola deja de escribirles; la ficha del alumno lo avisa).
// Marcar dos veces no cambia nada, así que un reenvío de Resend no necesita tabla de eventos. Si falla, 500 y Resend reintenta.
import { entorno } from "@/lib/entorno";
import { dominioDe, emailsQueRebotan, firmaResendValida } from "@/lib/correo/webhook-resend";
import { clienteAdmin } from "@/lib/supabase/admin";

export async function POST(req: Request): Promise<Response> {
  const secreto = entorno().RESEND_WEBHOOK_SECRET;
  const id = req.headers.get("svix-id") ?? "";
  const timestamp = req.headers.get("svix-timestamp") ?? "";
  const firma = req.headers.get("svix-signature") ?? "";
  if (!secreto || !firma) return Response.json({ ok: false, error: { codigo: "sin_firma", mensaje: "Falta la firma." } }, { status: 400 });

  const cuerpo = await req.text();
  if (!firmaResendValida({ secreto, cuerpo, id, timestamp, firma })) {
    return Response.json({ ok: false, error: { codigo: "firma", mensaje: "Firma no válida." } }, { status: 400 });
  }

  let evento: { type?: string; data?: { from?: unknown; to?: unknown; bounce?: { type?: unknown } } } | null = null;
  try {
    evento = JSON.parse(cuerpo);
  } catch {
    return Response.json({ ok: false, error: { codigo: "datos", mensaje: "Cuerpo no válido." } }, { status: 400 });
  }

  const emails = emailsQueRebotan(evento, dominioDe(entorno().RESEND_FROM));
  if (!emails.length) return Response.json({ ok: true, datos: { resultado: "ignorado" } });

  const { data, error } = await clienteAdmin().from("perfiles").update({ email_rebota: true }).in("email", emails).select("id");
  if (error) {
    console.error(JSON.stringify({ ruta: "webhooks/resend", evento: evento?.type, id, resultado: "error", error: error.message }));
    return Response.json({ ok: false, error: { codigo: "error", mensaje: "No se pudo aplicar el evento." } }, { status: 500 });
  }
  // Sin emails en el registro (datos personales): solo cuántos perfiles se marcaron
  console.info(JSON.stringify({ ruta: "webhooks/resend", evento: evento?.type, id, resultado: "aplicado", perfiles: data?.length ?? 0 }));
  return Response.json({ ok: true, datos: { resultado: "aplicado", perfiles: data?.length ?? 0 } });
}
