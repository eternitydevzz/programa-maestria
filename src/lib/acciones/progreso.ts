"use server";
// Marcar o desmarcar una clase como completada. RLS exige clase_visible(): no se puede marcar lo que no se ve.
// Los puntos los pone el trigger puntos_por_progreso (migración 0502): desmarcar no resta ni deja volver a sumar.
import { z } from "zod";
import { perfilParaAccion, tieneAcceso } from "@/lib/dal";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

const entrada = z.object({ claseId: z.uuid(), hecha: z.boolean() });

export async function marcarClase(claseId: string, hecha: boolean): Promise<Resultado<{ hecha: boolean }>> {
  const datos = entrada.safeParse({ claseId, hecha });
  if (!datos.success) return fallo("datos", "Clase no válida.");
  const yo = await perfilParaAccion("alumno");
  if (!yo) return fallo("sin_sesion", "Inicia sesión para guardar tu progreso.");
  if (!tieneAcceso(yo)) return fallo("pausado", "Tu acceso está pausado.");

  const supabase = await clienteServidor();
  const { error } = datos.data.hecha
    ? await supabase.from("progreso").upsert({ alumno_id: yo.id, clase_id: claseId }, { onConflict: "alumno_id,clase_id", ignoreDuplicates: true })
    : await supabase.from("progreso").delete().eq("alumno_id", yo.id).eq("clase_id", claseId);
  if (error) {
    return error.code === "42501" ? fallo("no_visible", "Esta clase todavía no está abierta para ti.") : fallo("error", "No hemos podido guardar tu progreso. Inténtalo de nuevo.");
  }
  return { ok: true, datos: { hecha: datos.data.hecha } };
}

// Pasos marcables de la checklist (RLS exige clase_visible)
export async function marcarPaso(claseId: string, indice: number, hecho: boolean): Promise<Resultado> {
  const datos = z.object({ claseId: z.uuid(), indice: z.number().int().min(0).max(99), hecho: z.boolean() }).safeParse({ claseId, indice, hecho });
  if (!datos.success) return fallo("datos", "Paso no válido.");
  const yo = await perfilParaAccion("alumno");
  if (!yo || !tieneAcceso(yo)) return fallo("sin_sesion", "Inicia sesión para guardar tus pasos.");
  const supabase = await clienteServidor();
  const { error } = hecho
    ? await supabase.from("pasos_hechos").upsert({ alumno_id: yo.id, clase_id: claseId, indice }, { ignoreDuplicates: true })
    : await supabase.from("pasos_hechos").delete().eq("alumno_id", yo.id).eq("clase_id", claseId).eq("indice", indice);
  return error ? fallo("error", "No hemos podido guardar el paso.") : { ok: true, datos: undefined };
}

// Mis notas: se guardan solas (800 ms después de dejar de escribir); solo las lee el alumno
export async function guardarNota(claseId: string, texto: string): Promise<Resultado<{ guardadaEn: string }>> {
  const datos = z.object({ claseId: z.uuid(), texto: z.string().max(20000, "La nota es demasiado larga (máximo 20.000 caracteres)") }).safeParse({ claseId, texto });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Nota no válida.");
  const yo = await perfilParaAccion();   // el equipo también (3 dic); la RLS decide qué clases puede anotar
  if (!yo || !tieneAcceso(yo)) return fallo("sin_sesion", "Inicia sesión para guardar tus notas.");
  const supabase = await clienteServidor();
  const ahora = new Date().toISOString();
  const { error } = texto.trim() === ""
    ? await supabase.from("notas").delete().eq("alumno_id", yo.id).eq("clase_id", claseId)
    : await supabase.from("notas").upsert({ alumno_id: yo.id, clase_id: claseId, texto, actualizada_en: ahora });
  return error ? fallo("error", "No hemos podido guardar tu nota. Inténtalo de nuevo.") : { ok: true, datos: { guardadaEn: ahora } };
}
