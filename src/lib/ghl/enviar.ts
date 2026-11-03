// Cron «ghl» (cada 5 min): envía la cola eventos_ghl al webhook de GHL con 5 s de timeout y 2 intentos, como enviarGHL
// de la Biblioteca. Las cuentas de prueba nunca llegan a la cola. Sin GHL_WEBHOOK_URL (local) no envía nada.
import "server-only";
import { entorno } from "@/lib/entorno";
import { clienteAdmin } from "@/lib/supabase/admin";
import { motivoErrorGHL, payloadGHL, TIPOS_GHL } from "./payload";

const TIMEOUT_MS = 5000;
const MAX_INTENTOS = 2;

export async function enviarPendientesGHL(): Promise<{ enviados: number; errores: number; sin_url?: true }> {
  const url = entorno().GHL_WEBHOOK_URL;
  if (!url) return { enviados: 0, errores: 0, sin_url: true };
  const admin = clienteAdmin();
  const { data: filas, error } = await admin
    .from("eventos_ghl")
    .select("id, tipo, datos, intentos, fecha")
    .eq("estado", "pendiente")
    .in("tipo", [...TIPOS_GHL])
    .order("fecha")
    .limit(50);
  if (error) throw new Error(`ghl: ${error.message}`);
  let enviados = 0, errores = 0;
  for (const f of filas ?? []) {
    const cuerpo = payloadGHL(f.tipo, f.datos as Record<string, unknown>, f.fecha);
    if (!cuerpo) {
      await admin.from("eventos_ghl").update({ estado: "error", error: "evento que no se envía a GHL" }).eq("id", f.id);
      continue;
    }
    try {
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!res.ok) throw new Error(motivoErrorGHL(res.status, await res.text().catch(() => "")));
      await admin.from("eventos_ghl").update({ estado: "enviado", intentos: f.intentos + 1, error: null }).eq("id", f.id);
      enviados++;
    } catch (e) {
      const intentos = f.intentos + 1;
      await admin
        .from("eventos_ghl")
        .update({ intentos, estado: intentos >= MAX_INTENTOS ? "error" : "pendiente", error: String((e as Error).message).slice(0, 500) })
        .eq("id", f.id);
      errores++;
    }
  }
  return { enviados, errores };
}
