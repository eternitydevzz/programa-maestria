"use server";
// Notas libres (contrato C8, mejora 12; maqueta notas-v2a «Cuaderno», Cristian 2 dic). Con la sesión del alumno: RLS
// solo deja tocar las suyas y crear o cambiar con acceso. Las notas de clase siguen en progreso.ts (guardarNota).
import { z } from "zod";
import { perfilParaAccion, tieneAcceso } from "@/lib/dal";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

const id = z.uuid();
const nota = z.object({
  id,
  titulo: z.string().max(120, "El título es demasiado largo (máximo 120 caracteres)"),
  texto: z.string().max(20000, "La nota es demasiado larga (máximo 20.000 caracteres)"),
});

// Cualquier rol con sesión (Cristian, 3 dic): el equipo también escribe sus notas (antes le salía «Inicia sesión»)
async function alumno() {
  const yo = await perfilParaAccion();
  if (!yo) return fallo("sin_sesion", "Inicia sesión para guardar tus notas.");
  if (!tieneAcceso(yo)) return fallo("pausado", "Tu acceso está pausado.");
  return yo;
}

export async function crearNotaLibre(): Promise<Resultado<{ id: string; actualizada: string }>> {
  const yo = await alumno();
  if ("ok" in yo) return yo;
  const supabase = await clienteServidor();
  const { data, error } = await supabase.from("notas_libres").insert({ alumno_id: yo.id }).select("id, actualizada_en").single();
  return error || !data ? fallo("error", "No hemos podido crear la nota. Inténtalo de nuevo.") : { ok: true, datos: { id: data.id as string, actualizada: data.actualizada_en as string } };
}

export async function guardarNotaLibre(entrada: { id: string; titulo: string; texto: string }): Promise<Resultado<{ actualizada: string }>> {
  const datos = nota.safeParse(entrada);
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Nota no válida.");
  const yo = await alumno();
  if ("ok" in yo) return yo;
  const supabase = await clienteServidor();
  const ahora = new Date().toISOString();
  const { data, error } = await supabase.from("notas_libres").update({ titulo: datos.data.titulo, texto: datos.data.texto, actualizada_en: ahora })
    .eq("id", datos.data.id).eq("alumno_id", yo.id).select("id");
  if (error || !data?.length) return fallo("error", "No hemos podido guardar tu nota. Inténtalo de nuevo.");
  return { ok: true, datos: { actualizada: ahora } };
}

export async function borrarNotaLibre(notaId: string): Promise<Resultado<null>> {
  if (!id.safeParse(notaId).success) return fallo("datos", "Nota no válida.");
  const yo = await perfilParaAccion("alumno");
  if (!yo) return fallo("sin_sesion", "Inicia sesión para borrar tus notas.");
  const supabase = await clienteServidor();
  const { error } = await supabase.from("notas_libres").delete().eq("id", notaId).eq("alumno_id", yo.id);
  return error ? fallo("error", "No hemos podido borrar la nota. Inténtalo de nuevo.") : { ok: true, datos: null };
}
