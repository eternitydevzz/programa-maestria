// Cola de emails (plan principal §5.7): cada email se guarda primero en emails_salida con una clave única
// (nunca se envía dos veces) y se envía por la API de Resend con 5 s de timeout. Los urgentes (código) se envían
// al momento; el cron /api/cron/emails reintenta los pendientes. Sin RESEND_API_KEY (local), se escribe en la consola.
import "server-only";
import { entorno } from "@/lib/entorno";
import { clienteAdmin } from "@/lib/supabase/admin";
import { cuerpoResend } from "./cuerpo-resend";
import { componer, PLANTILLAS, type Textos, type TipoEmail } from "./plantillas";
import { asuntoPrueba, MARCA_PRUEBA } from "./prueba";

const TIMEOUT_MS = 5000;
const MAX_INTENTOS = 2;

type Datos = Record<string, unknown>;

// secretos: datos que se usan para enviar pero NO se guardan (el código de verificación nunca se guarda en claro).
// Un email con secretos solo se puede enviar al momento: si falla, el alumno pide otro código.
export async function encolarEmail(tipo: TipoEmail, para: string, claveUnica: string, datos: Datos, alMomento = false, secretos?: Datos) {
  const admin = clienteAdmin();
  const { data, error } = await admin
    .from("emails_salida")
    .upsert({ para, tipo, clave_unica: claveUnica, datos }, { onConflict: "clave_unica", ignoreDuplicates: true })
    .select("id")
    .maybeSingle();
  if (error) throw new Error(`No se pudo encolar el email ${tipo}: ${error.message}`);
  if (alMomento && data?.id) await enviarUno(data.id, secretos);
}

// Envía un email de la cola y deja su estado (enviado / error) con el número de intentos
export async function enviarUno(id: string, secretos?: Datos): Promise<boolean> {
  const admin = clienteAdmin();
  const { data: fila } = await admin.from("emails_salida").select("id, para, tipo, datos, intentos, estado").eq("id", id).single();
  if (!fila || fila.estado !== "pendiente") return false;
  // Email que rebota (webhook de Resend, Fase C): la cola no le escribe más (L3.5). Los que llevan un código (secretos)
  // los pide la persona en ese momento y sí se intentan, por si ya arregló su buzón (Cristian, 31 oct)
  if (!secretos) {
    const { data: rebota } = await admin.from("perfiles").select("id").eq("email", fila.para).eq("email_rebota", true).limit(1).maybeSingle();
    if (rebota) {
      await admin.from("emails_salida").update({ estado: "error", error: "email rebota: no se envía" }).eq("id", id);
      return false;
    }
  }
  const { SITE_URL, RESEND_API_KEY, RESEND_FROM, RESEND_REPLY_TO } = entorno();
  if (!PLANTILLAS[fila.tipo as TipoEmail]) {
    await admin.from("emails_salida").update({ estado: "error", error: `plantilla ${fila.tipo} no existe` }).eq("id", id);
    return false;
  }
  // Con los textos editados en Panel → Ajustes → Emails, si los hay
  const { data: ajuste } = await admin.from("ajustes").select("valor").eq("clave", "textos_emails").maybeSingle();
  const textos = ((ajuste?.valor ?? {}) as Record<string, Textos>)[String(fila.tipo)] ?? null;
  const email = componer(fila.tipo as TipoEmail, SITE_URL, { ...(fila.datos as Datos), ...secretos }, textos);
  if ((fila.datos as Datos)[MARCA_PRUEBA]) email.asunto = asuntoPrueba(email.asunto);

  if (!RESEND_API_KEY) {
    if (process.env.NODE_ENV === "production") throw new Error("Falta RESEND_API_KEY en producción");
    console.info(`[email ${fila.tipo} → ${fila.para}] ${email.asunto}\n${email.texto}`);
    await admin.from("emails_salida").update({ estado: "enviado", intentos: fila.intentos + 1, resend_id: "local" }).eq("id", id);
    return true;
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": id },
      body: JSON.stringify(cuerpoResend({ from: RESEND_FROM, replyTo: RESEND_REPLY_TO, para: fila.para, asunto: email.asunto, html: email.html, texto: email.texto })),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const cuerpo = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok) throw new Error(cuerpo.message ?? `Resend respondió ${res.status}`);
    await admin.from("emails_salida").update({ estado: "enviado", intentos: fila.intentos + 1, resend_id: cuerpo.id ?? null, error: null }).eq("id", id);
    return true;
  } catch (e) {
    // Sin los secretos (código) no se puede reintentar desde la cola: queda en error
    const intentos = secretos ? MAX_INTENTOS : fila.intentos + 1;
    await admin
      .from("emails_salida")
      .update({ intentos, estado: intentos >= MAX_INTENTOS ? "error" : "pendiente", error: String((e as Error).message).slice(0, 500) })
      .eq("id", id);
    return false;
  }
}

// Para el cron: hasta 50 pendientes por vuelta
export async function enviarPendientes(): Promise<{ enviados: number; fallidos: number }> {
  const admin = clienteAdmin();
  const { data } = await admin
    .from("emails_salida")
    .select("id")
    .eq("estado", "pendiente")
    .neq("tipo", 19) // el código solo se envía al momento: la cola no lo tiene
    .lte("enviar_desde", new Date().toISOString())
    .order("fecha")
    .limit(50);
  let enviados = 0;
  let fallidos = 0;
  for (const { id } of data ?? []) {
    if (await enviarUno(id)) enviados++;
    else fallidos++;
  }
  return { enviados, fallidos };
}
