"use server";
// Entregables (Fase 4, técnico §7). Enviar: solo el programa completo, en una clase que ve (RLS lo exige también).
// Revisar: revisor o admin. Los puntos, la notificación y los emails 11 y 12 los ponen los triggers (0502).
import { refresh } from "next/cache";
import { after } from "next/server";
import { esClub, perfilParaAccion, tieneAcceso } from "@/lib/dal";
import { esquemaEnvio, esquemaRevision, mensajeDeError } from "@/lib/entregables/reglas";
import { prerevisarEntregable } from "@/lib/entregables/prerevision";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

export async function enviarEntregable(claseId: string, texto: string, enlace: string): Promise<Resultado<{ id: string }>> {
  const yo = await perfilParaAccion("alumno");
  if (!yo) return fallo("sin_sesion", "Inicia sesión para enviar tu entregable.");
  if (!tieneAcceso(yo)) return fallo("pausado", "Tu acceso está pausado.");
  if (esClub(yo)) return fallo("no_permitido", "Los entregables con revisión están en el programa completo.");
  const datos = esquemaEnvio.safeParse({ claseId, texto, enlace });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Entregable no válido.");

  const supabase = await clienteServidor();
  const { data, error } = await supabase
    .from("entregables")
    .insert({ alumno_id: yo.id, clase_id: datos.data.claseId, texto: datos.data.texto, enlace: datos.data.enlace })
    .select("id")
    .single();
  if (error || !data) {
    const conocido = mensajeDeError(error?.message);
    if (conocido) return { ok: false, error: conocido };
    if (error?.code === "23505") return fallo("ya_pendiente", "Ya tienes un entregable esperando revisión en esta clase.");
    if (error?.code === "42501") return fallo("no_permitido", "Esta clase todavía no admite tu entregable.");
    console.error(JSON.stringify({ accion: "enviarEntregable", alumno: yo.id, error: error?.message }));
    return fallo("error", "No hemos podido enviar tu entregable. Inténtalo de nuevo.");
  }

  // La pre-revisión de la IA va después de responder: el alumno no espera a Claude
  after(async () => {
    try {
      await prerevisarEntregable(data.id);
    } catch (e) {
      console.error(JSON.stringify({ accion: "prerevision", entregable: data.id, error: (e as Error).message }));
    }
  });
  refresh();
  return { ok: true, datos: { id: data.id } };
}

export async function revisarEntregable(id: string, decision: "aprobado" | "a_corregir", feedback: string): Promise<Resultado> {
  const yo = await perfilParaAccion("revisor", "admin");
  if (!yo) return fallo("sin_permiso", "No tienes permiso para revisar entregables.");
  const datos = esquemaRevision.safeParse({ id, decision, feedback });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Revisión no válida.");

  const supabase = await clienteServidor();
  const { data, error } = await supabase
    .from("entregables")
    .update({ estado: datos.data.decision, feedback: datos.data.feedback || null })
    .eq("id", datos.data.id)
    .select("id");
  if (error) {
    const conocido = mensajeDeError(error.message);
    if (conocido) return { ok: false, error: conocido };
    console.error(JSON.stringify({ accion: "revisarEntregable", entregable: id, error: error.message }));
    return fallo("error", "No hemos podido guardar la revisión. Inténtalo de nuevo.");
  }
  if (!data?.length) return fallo("no_existe", "Ese entregable ya no existe.");
  refresh();
  return { ok: true, datos: undefined };
}
