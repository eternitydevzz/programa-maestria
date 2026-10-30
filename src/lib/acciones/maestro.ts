"use server";
// Maestro (Fase 6 · A3a, plan §5.8): 👍 / 👎 del alumno y el panel «Respuestas de Maestro» (editor y admin).
// El alumno vota con valorar_respuesta() (solo sus preguntas). El panel escribe con la sesión (RLS «editor y admin
// escriben» de respuestas_guardadas) y deja cada cambio en auditoría. respuestas_guardadas no está en la caché de
// contenido: no hace falta updateTag.
import { z } from "zod";
import { perfilParaAccion, type Perfil } from "@/lib/dal";
import { esquemaRespuesta, type FormRespuesta } from "@/lib/maestro/maestro";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

const SIN_PERMISO = "Solo el equipo de contenido puede cambiar las respuestas de Maestro.";
const NO_GUARDADO = "No hemos podido guardar el cambio. Inténtalo de nuevo.";
const uuid = z.uuid();

export async function valorarRespuesta(preguntaId: string, util: boolean): Promise<Resultado> {
  const yo = await perfilParaAccion("alumno", "editor", "admin");
  if (!yo) return fallo("sin_sesion", "Inicia sesión para valorar la respuesta.");
  const datos = z.object({ id: uuid, util: z.boolean() }).safeParse({ id: preguntaId, util });
  if (!datos.success) return fallo("datos", "No hemos podido guardar tu valoración.");
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("valorar_respuesta", { p_pregunta: datos.data.id, p_util: datos.data.util });
  if (error) return fallo("error", "No hemos podido guardar tu valoración.");
  return { ok: true, datos: undefined };
}

async function auditar(yo: Perfil, accion: string, objeto: string, antes: unknown, despues: unknown) {
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion, objeto, antes, despues });
}

// Crear (id = null) o cambiar una respuesta. El módulo sale de la clase elegida (para el filtro y el drip).
export async function guardarRespuesta(id: string | null, form: FormRespuesta): Promise<Resultado<{ id: string }>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  const datos = z.object({ id: uuid.nullable(), form: esquemaRespuesta }).safeParse({ id, form });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? NO_GUARDADO);
  const f = datos.data.form;
  const supabase = await clienteServidor();
  let moduloId: string | null = null;
  if (f.claseId) {
    const { data: c } = await supabase.from("clases").select("modulo_id").eq("id", f.claseId).maybeSingle();
    if (!c) return fallo("no_existe", "Esa clase ya no existe.");
    moduloId = c.modulo_id as string;
  }
  const fila = {
    pregunta: f.pregunta, variantes: f.variantes, respuesta: f.respuesta, clase_id: f.claseId, modulo_id: moduloId,
    estado: f.publicada ? "publicada" : "borrador", actualizada_por: yo.id,
  };
  if (!datos.data.id) {
    const { data, error } = await supabase.from("respuestas_guardadas").insert({ ...fila, origen: "equipo" }).select("id").single();
    if (error || !data) return fallo("error", NO_GUARDADO);
    await auditar(yo, "crear_respuesta", `respuesta:${data.id}`, null, fila);
    return { ok: true, datos: { id: data.id as string } };
  }
  const { data: antes } = await supabase.from("respuestas_guardadas").select("pregunta, respuesta, estado, clase_id").eq("id", datos.data.id).maybeSingle();
  if (!antes) return fallo("no_existe", "Esa respuesta ya no existe.");
  const { error } = await supabase.from("respuestas_guardadas").update(fila).eq("id", datos.data.id);
  if (error) return fallo("error", NO_GUARDADO);
  await auditar(yo, "guardar_respuesta", `respuesta:${datos.data.id}`, antes, fila);
  return { ok: true, datos: { id: datos.data.id } };
}

export async function borrarRespuesta(id: string): Promise<Resultado> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  if (!uuid.safeParse(id).success) return fallo("datos", NO_GUARDADO);
  const supabase = await clienteServidor();
  const { data: antes } = await supabase.from("respuestas_guardadas").select("pregunta, respuesta, origen, estado, clase_id").eq("id", id).maybeSingle();
  if (!antes) return fallo("no_existe", "Esa respuesta ya no existe.");
  const { error } = await supabase.from("respuestas_guardadas").delete().eq("id", id);
  if (error) return fallo("error", "No hemos podido borrarla. Puede que alumnos la hayan usado: pásala a borrador.");
  await auditar(yo, "borrar_respuesta", `respuesta:${id}`, antes, null);
  return { ok: true, datos: undefined };
}
