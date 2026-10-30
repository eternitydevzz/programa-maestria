"use server";
// Acciones del panel de contenido (Fase 3 · entrega 1, plan técnico §7): solo editor y admin.
// Escriben con la sesión del usuario, así que RLS («editor y admin escriben») es la segunda puerta. Cada cambio
// queda en auditoria con el antes y el después. Si otra persona cambió lo mismo antes, «conflicto» (actualizado_en).
// Todas caducan la caché del catálogo (updateTag('contenido'), plan técnico §6) para que el alumno vea el cambio ya.
import { updateTag } from "next/cache";
import { z } from "zod";
import { perfilParaAccion, type Perfil } from "@/lib/dal";
import type { EstructuraModulo } from "@/lib/contenido/arbol";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

const SIN_PERMISO = "Solo el equipo de contenido puede cambiar esto.";
const NO_GUARDADO = "No hemos podido guardar el cambio. Inténtalo de nuevo.";
const CONFLICTO = "Otra persona cambió esto hace un momento. Recarga la página para ver su cambio.";

const uuid = z.uuid();
const version = z.string().min(10).max(40);
const titulo = z.string().trim().min(2, "El título necesita al menos 2 letras.").max(120, "El título es demasiado largo (máx. 120).");
const semana = z.number().int().min(1, "La semana empieza en 1.").max(104, "Como mucho, semana 104.");

// Después de cada cambio guardado: auditoría y caché del catálogo caducada
async function auditar(yo: Perfil, accion: string, objeto: string, antes: unknown, despues: unknown) {
  updateTag("contenido");
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion, objeto, antes, despues });
}

// ---------------------------------------------------------------------------------------------------------
// Módulo: título, visible, planes y desbloqueo (drip por plan o fecha)
const esquemaModulo = z.object({
  titulo: titulo.optional(),
  oculto: z.boolean().optional(),
  enMembresia: z.boolean().optional(),
  enCompleto: z.boolean().optional(),
  dripMembresia: semana.optional(),
  dripCompleto: semana.optional(),
  desbloqueoFecha: z.union([z.iso.date(), z.null()]).optional(),
}).strict();
export type CambiosModulo = z.infer<typeof esquemaModulo>;

const COLUMNA: Record<keyof CambiosModulo, string> = {
  titulo: "titulo", oculto: "oculto", enMembresia: "en_membresia", enCompleto: "en_completo",
  dripMembresia: "drip_membresia_semana", dripCompleto: "drip_completo_semana", desbloqueoFecha: "desbloqueo_fecha",
};

export async function guardarModulo(id: string, ver: string, cambios: CambiosModulo): Promise<Resultado<{ version: string }>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  const datos = z.object({ id: uuid, ver: version, cambios: esquemaModulo }).safeParse({ id, ver, cambios });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? NO_GUARDADO);
  const fila = Object.fromEntries(Object.entries(datos.data.cambios).map(([k, v]) => [COLUMNA[k as keyof CambiosModulo], v]));
  if (!Object.keys(fila).length) return { ok: true, datos: { version: ver } };

  const supabase = await clienteServidor();
  const { data: antes } = await supabase.from("modulos").select(Object.keys(fila).join(", ")).eq("id", id).maybeSingle();
  const { data, error } = await supabase.from("modulos").update(fila).eq("id", id).eq("actualizado_en", ver).select("actualizado_en").maybeSingle();
  if (error) return fallo("error", NO_GUARDADO);
  if (!data) return antes ? fallo("conflicto", CONFLICTO) : fallo("no_existe", "Ese módulo ya no existe.");
  await auditar(yo, "guardar_modulo", `modulo:${id}`, antes, fila);
  return { ok: true, datos: { version: data.actualizado_en as string } };
}

// ---------------------------------------------------------------------------------------------------------
// Renombrar una clase o un grupo (clic en el título)
export async function renombrarClase(id: string, ver: string, nuevo: string): Promise<Resultado<{ version: string }>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  const datos = z.object({ id: uuid, ver: version, nuevo: titulo }).safeParse({ id, ver, nuevo });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? NO_GUARDADO);
  const supabase = await clienteServidor();
  const { data: antes } = await supabase.from("clases").select("titulo").eq("id", id).maybeSingle();
  const { data, error } = await supabase.from("clases").update({ titulo: datos.data.nuevo }).eq("id", id).eq("actualizado_en", ver).select("actualizado_en").maybeSingle();
  if (error) return fallo("error", NO_GUARDADO);
  if (!data) return antes ? fallo("conflicto", CONFLICTO) : fallo("no_existe", "Esa clase ya no existe.");
  await auditar(yo, "renombrar_clase", `clase:${id}`, antes, { titulo: datos.data.nuevo });
  return { ok: true, datos: { version: data.actualizado_en as string } };
}

export async function renombrarGrupo(id: string, nuevo: string): Promise<Resultado> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  const datos = z.object({ id: uuid, nuevo: titulo }).safeParse({ id, nuevo });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? NO_GUARDADO);
  const supabase = await clienteServidor();
  const { data: antes } = await supabase.from("grupos").select("nombre").eq("id", id).maybeSingle();
  const { data, error } = await supabase.from("grupos").update({ nombre: datos.data.nuevo }).eq("id", id).select("id").maybeSingle();
  if (error || !data) return fallo("error", NO_GUARDADO);
  await auditar(yo, "renombrar_grupo", `grupo:${id}`, antes, { nombre: datos.data.nuevo });
  return { ok: true, datos: undefined };
}

// ---------------------------------------------------------------------------------------------------------
// Orden de los módulos (la lista entera). El drip sigue al orden (lo recalcula ordenar_modulos): devuelve las
// semanas y versiones nuevas de cada módulo para que el panel no se quede con las viejas.
export type ModuloReordenado = { id: string; dripMembresia: number; dripCompleto: number; version: string };
export async function ordenarModulos(ids: string[]): Promise<Resultado<ModuloReordenado[]>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  const datos = z.array(uuid).min(1).max(200).safeParse(ids);
  if (!datos.success) return fallo("datos", NO_GUARDADO);
  const supabase = await clienteServidor();
  const { data: antes } = await supabase.from("modulos").select("id, drip_membresia_semana, drip_completo_semana").order("orden");
  const { error } = await supabase.rpc("ordenar_modulos", { p_ids: datos.data });
  if (error) return fallo("error", error.message.includes("lista_incompleta") ? "La lista de módulos no está completa. Recarga la página." : NO_GUARDADO);
  const { data: despues } = await supabase.from("modulos").select("id, drip_membresia_semana, drip_completo_semana, actualizado_en");
  await auditar(yo, "ordenar_modulos", "modulos", antes ?? [], datos.data);
  return { ok: true, datos: (despues ?? []).map((m) => ({ id: m.id as string, dripMembresia: m.drip_membresia_semana as number, dripCompleto: m.drip_completo_semana as number, version: m.actualizado_en as string })) };
}

// ---------------------------------------------------------------------------------------------------------
// Estructura (grupos y clases) de los módulos tocados: arrastrar, ↑ ↓ y «Mover a…». Devuelve los números nuevos.
const esquemaEstructura = z.array(z.object({
  modulo: uuid,
  grupos: z.array(z.object({ grupo: uuid, clases: z.array(uuid).max(300) })).max(50),
})).min(1).max(10);
export type ClaseRenumerada = { id: string; num: string; version: string };

export async function guardarEstructura(estructura: EstructuraModulo[]): Promise<Resultado<ClaseRenumerada[]>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  const datos = esquemaEstructura.safeParse(estructura);
  if (!datos.success) return fallo("datos", NO_GUARDADO);
  const modulos = datos.data.map((m) => m.modulo);
  const supabase = await clienteServidor();
  const { data: antes } = await supabase.from("clases").select("id, modulo_id, grupo_id, num").in("modulo_id", modulos).order("orden");
  const { error } = await supabase.rpc("guardar_estructura", { p: datos.data });
  if (error) return fallo("error", NO_GUARDADO);
  const { data: despues } = await supabase.from("clases").select("id, num, actualizado_en").in("modulo_id", modulos);
  await auditar(yo, "guardar_estructura", `modulos:${modulos.join(",")}`, antes, datos.data);
  return { ok: true, datos: (despues ?? []).map((c) => ({ id: c.id as string, num: c.num as string, version: c.actualizado_en as string })) };
}
