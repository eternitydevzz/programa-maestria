"use server";
// Panel → Directos (plan §8.6b, maqueta panel-gestion.html?tab=directos): nueva sesión, «Crear la serie L/X/V» de las
// próximas N semanas (los días, la hora y la duración de ajustes.directos), la grabación de cada sesión pasada y el enlace
// de la sala por defecto. Solo el admin (RLS «admin escribe directos»). La hora se elige en Nueva York.
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { perfilParaAccion } from "@/lib/dal";
import { CONFIG_POR_DEFECTO, esquemaDirecto, esquemaSerie, serie, type ConfigDirectos } from "@/lib/directos/horario";
import { enNuevaYork } from "@/lib/horario";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

const auditar = (quien: string, accion: string, objeto: string, despues?: unknown) => clienteAdmin().from("auditoria").insert({ quien, accion, objeto, despues });

export async function crearDirecto(_: unknown, form: FormData): Promise<Resultado> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede crear directos.");
  const datos = esquemaDirecto.safeParse(Object.fromEntries(["titulo", "tipo", "host", "fecha", "hora", "duracion_min", "enlace_sala", "modulo_id", "descripcion"].map((k) => [k, form.get(k) ?? ""])));
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Revisa la sesión.");
  const { fecha, hora, ...d } = datos.data;
  const supabase = await clienteServidor();
  const { error } = await supabase.from("directos").insert({ ...d, inicio: enNuevaYork(fecha, `${hora}:00`).toISOString() });
  if (error) return fallo("error", "No se ha podido crear la sesión.");
  await auditar(yo.id, "directo_nuevo", `directo:${d.titulo}`, { fecha, hora, tipo: d.tipo });
  revalidatePath("/admin/directos");
  return { ok: true, datos: undefined };
}

export async function crearSerie(_: unknown, form: FormData): Promise<Resultado<{ creados: number; saltados: number }>> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede crear directos.");
  const datos = esquemaSerie.safeParse({ desde: form.get("desde"), semanas: form.get("semanas") });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Revisa la serie.");
  const supabase = await clienteServidor();
  const { data: cfg } = await supabase.from("ajustes").select("valor").eq("clave", "directos").maybeSingle();
  const c: ConfigDirectos = { ...CONFIG_POR_DEFECTO, ...((cfg?.valor ?? {}) as Partial<ConfigDirectos>) };
  const fechas = serie(datos.data.desde, datos.data.semanas, c).filter((f) => f.getTime() > Date.now());
  // No duplica: salta las que ya tienen un directo a esa misma hora
  const { data: ya } = await supabase.from("directos").select("inicio").in("inicio", fechas.map((f) => f.toISOString()));
  const ocupadas = new Set((ya ?? []).map((x) => new Date(x.inicio as string).getTime()));
  const nuevas = fechas.filter((f) => !ocupadas.has(f.getTime()));
  if (nuevas.length) {
    const { error } = await supabase.from("directos").insert(nuevas.map((f) => ({ titulo: c.titulo ?? "Directo", tipo: "semanal", inicio: f.toISOString(), duracion_min: c.duracion_min })));
    if (error) return fallo("error", "No se ha podido crear la serie.");
  }
  await auditar(yo.id, "directos_serie", `serie:${datos.data.desde}`, { semanas: datos.data.semanas, creados: nuevas.length });
  revalidatePath("/admin/directos");
  return { ok: true, datos: { creados: nuevas.length, saltados: fechas.length - nuevas.length } };
}

type Supa = Awaited<ReturnType<typeof clienteServidor>>;

// Cada grabación es una clase del bonus B01, solo del completo (Cristian, 2 nov: B01 se abre como un módulo y las
// grabaciones salen del Calendario). La clase se encuentra por su vídeo de Bunny: poner crea, cambiar actualiza y
// quitar (o borrar el directo) la borra. Caduca la caché del catálogo para que se vea ya.
async function claseDeGrabacion(supabase: Supa, bunnyId: string): Promise<{ moduloId: string; claseId: string | null } | null> {
  const { data: b01 } = await supabase.from("modulos").select("id").eq("es_bonus", true).order("orden").limit(1).maybeSingle();
  if (!b01) return null;
  const { data: clases } = await supabase.from("clases").select("id").eq("modulo_id", b01.id);
  const ids = (clases ?? []).map((c) => c.id as string);
  if (!bunnyId || !ids.length) return { moduloId: b01.id, claseId: null };
  const { data } = await supabase.from("clases_contenido").select("clase_id").in("clase_id", ids).eq("bunny_video_id", bunnyId).limit(1).maybeSingle();
  return { moduloId: b01.id, claseId: (data?.clase_id as string | undefined) ?? null };
}

async function sincronizarGrabacion(supabase: Supa, d: { titulo: string; inicio: string; duracion_min: number }, antes: string | null, ahora: string | null): Promise<boolean> {
  const ya = await claseDeGrabacion(supabase, antes ?? "");
  if (!ya) return false;
  if (ya.claseId && !ahora) {
    const { error } = await supabase.from("clases").delete().eq("id", ya.claseId);
    if (error) return false;
  } else if (ya.claseId && ahora) {
    const { error } = await supabase.from("clases_contenido").update({ bunny_video_id: ahora }).eq("clase_id", ya.claseId);
    if (error) return false;
  } else if (ahora) {
    let { data: grupo } = await supabase.from("grupos").select("id").eq("modulo_id", ya.moduloId).order("orden").limit(1).maybeSingle();
    if (!grupo) ({ data: grupo } = await supabase.from("grupos").insert({ modulo_id: ya.moduloId, nombre: "Grabaciones", orden: 1 }).select("id").single());
    if (!grupo) return false;
    const { data: clases } = await supabase.from("clases").select("num, orden").eq("modulo_id", ya.moduloId);
    const lista = clases ?? [];
    const fecha = new Date(d.inicio).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short", timeZone: "America/New_York" }).replace(/\./g, "").replace(",", "");
    const { data: clase, error } = await supabase.from("clases").insert({
      modulo_id: ya.moduloId, grupo_id: grupo.id, tipo: "grabada", estado: "publicada", solo_completo: true,
      num: String(Math.max(0, ...lista.map((c) => Number(c.num) || 0)) + 1).padStart(2, "0"),
      orden: Math.max(0, ...lista.map((c) => c.orden as number)) + 1,
      titulo: `${d.titulo} · ${fecha}`, duracion_min: d.duracion_min,
    }).select("id").single();
    if (error || !clase) return false;
    const { error: e2 } = await supabase.from("clases_contenido").insert({ clase_id: clase.id, bunny_video_id: ahora });
    if (e2) { await supabase.from("clases").delete().eq("id", clase.id); return false; }
  }
  updateTag("contenido");
  return true;
}

// La grabación de una sesión (el ID del vídeo en Bunny) o vacía para quitarla. También crea, cambia o borra su clase en B01.
export async function guardarGrabacion(id: string, bunnyId: string): Promise<Resultado> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede cambiar directos.");
  const datos = z.object({ id: z.uuid(), bunny: z.string().trim().max(80).regex(/^[A-Za-z0-9-]*$/, "El ID de Bunny solo lleva letras, números y guiones") }).safeParse({ id, bunny: bunnyId });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "ID no válido.");
  const supabase = await clienteServidor();
  const { data: d } = await supabase.from("directos").select("titulo, inicio, duracion_min, grabacion_bunny_id").eq("id", id).maybeSingle();
  if (!d) return fallo("datos", "Sesión no encontrada.");
  const { error } = await supabase.from("directos").update({ grabacion_bunny_id: datos.data.bunny || null }).eq("id", id);
  if (error) return fallo("error", "No se ha podido guardar la grabación.");
  if (!(await sincronizarGrabacion(supabase, d, d.grabacion_bunny_id, datos.data.bunny || null))) {
    return fallo("error", "La grabación se guardó, pero no su clase en B01. Vuelve a guardarla.");
  }
  await auditar(yo.id, "directo_grabacion", `directo:${id}`, { bunny: datos.data.bunny || null });
  revalidatePath("/admin/directos");
  return { ok: true, datos: undefined };
}

export async function borrarDirecto(id: string): Promise<Resultado> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede borrar directos.");
  if (!z.uuid().safeParse(id).success) return fallo("datos", "Sesión no válida.");
  const supabase = await clienteServidor();
  const { data: d } = await supabase.from("directos").select("titulo, inicio, duracion_min, grabacion_bunny_id").eq("id", id).maybeSingle();
  const { error } = await supabase.from("directos").delete().eq("id", id);
  if (error) return fallo("error", "No se ha podido borrar la sesión.");
  if (d?.grabacion_bunny_id) await sincronizarGrabacion(supabase, d, d.grabacion_bunny_id, null);
  await auditar(yo.id, "directo_borrado", `directo:${id}`);
  revalidatePath("/admin/directos");
  return { ok: true, datos: undefined };
}

// El enlace de la sala por defecto (el de cada sesión manda sobre este). Vacío = «La sala todavía no está lista»
export async function guardarSalaPorDefecto(_: unknown, form: FormData): Promise<Resultado> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede cambiar la sala.");
  const datos = z.string().trim().max(500).refine((v) => v === "" || /^https:\/\/\S+$/.test(v), "El enlace empieza por https://").safeParse(form.get("enlace") ?? "");
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Enlace no válido.");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("ajustes").select("valor").eq("clave", "directos").maybeSingle();
  const valor = { ...CONFIG_POR_DEFECTO, ...((data?.valor ?? {}) as object), enlace_sala: datos.data || null };
  const { error } = await supabase.from("ajustes").upsert({ clave: "directos", valor, actualizado_por: yo.id, actualizado_en: new Date().toISOString() });
  if (error) return fallo("error", "No se ha podido guardar.");
  await auditar(yo.id, "directos_sala", "ajustes:directos");
  revalidatePath("/admin/directos");
  return { ok: true, datos: undefined };
}
