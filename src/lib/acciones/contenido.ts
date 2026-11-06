"use server";
// Acciones del panel de contenido (Fase 3 · entrega 1, plan técnico §7): solo editor y admin.
// Escriben con la sesión del usuario, así que RLS («editor y admin escriben») es la segunda puerta. Cada cambio
// queda en auditoria con el antes y el después. Si otra persona cambió lo mismo antes, «conflicto» (actualizado_en).
// Todas caducan la caché del catálogo (updateTag('contenido'), plan técnico §6) para que el alumno vea el cambio ya.
import { updateTag } from "next/cache";
import sharp from "sharp";
import { z } from "zod";
import { perfilParaAccion, type Perfil } from "@/lib/dal";
import type { EstructuraModulo } from "@/lib/contenido/arbol";
import { planClaseNueva } from "@/lib/contenido/clase-nueva";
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
  publicado: z.boolean().optional(),   // estado publicada / borrador (Classroom del admin, 2 nov)
  proximamente: z.boolean().optional(), // se ve la tarjeta, pero no se abre (engranaje, 2 nov)
}).strict();
export type CambiosModulo = z.infer<typeof esquemaModulo>;

const COLUMNA: Record<keyof CambiosModulo, string> = {
  titulo: "titulo", oculto: "oculto", enMembresia: "en_membresia", enCompleto: "en_completo",
  dripMembresia: "drip_membresia_semana", dripCompleto: "drip_completo_semana", desbloqueoFecha: "desbloqueo_fecha",
  publicado: "estado", proximamente: "proximamente",
};

export async function guardarModulo(id: string, ver: string, cambios: CambiosModulo): Promise<Resultado<{ version: string }>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  const datos = z.object({ id: uuid, ver: version, cambios: esquemaModulo }).safeParse({ id, ver, cambios });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? NO_GUARDADO);
  const fila = Object.fromEntries(Object.entries(datos.data.cambios).map(([k, v]) => [
    COLUMNA[k as keyof CambiosModulo], k === "publicado" ? (v ? "publicada" : "borrador") : v,
  ]));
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

// ---------------------------------------------------------------------------------------------------------
// «Publicar módulo completo» (entrega 4; Cristian, 30 oct): el módulo y TODAS sus clases en borrador pasan a publicados,
// en una transacción (publicar_modulo). Devuelve lo que hace falta para «Deshacer» y las versiones nuevas.
export type ModuloPublicado = {
  clases: { id: string; version: string }[];   // las que cambiaron (publicadas, o vueltas a borrador al deshacer)
  moduloVersion: string;
  moduloEstabaEnBorrador: boolean;
};

async function versionesTras(moduloId: string, ids: string[], estabaEnBorrador: boolean): Promise<ModuloPublicado> {
  const supabase = await clienteServidor();
  const [{ data: m }, { data: cs }] = await Promise.all([
    supabase.from("modulos").select("actualizado_en").eq("id", moduloId).maybeSingle(),
    ids.length ? supabase.from("clases").select("id, actualizado_en").in("id", ids) : Promise.resolve({ data: [] as { id: string; actualizado_en: string }[] }),
  ]);
  return {
    clases: (cs ?? []).map((c) => ({ id: c.id as string, version: c.actualizado_en as string })),
    moduloVersion: (m?.actualizado_en as string | undefined) ?? "",
    moduloEstabaEnBorrador: estabaEnBorrador,
  };
}

export async function publicarModuloCompleto(moduloId: string): Promise<Resultado<ModuloPublicado>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  if (!uuid.safeParse(moduloId).success) return fallo("datos", NO_GUARDADO);
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("publicar_modulo", { p_modulo: moduloId });
  if (error) return error.message.includes("no_existe") ? fallo("no_existe", "Ese módulo ya no existe.") : fallo("error", NO_GUARDADO);
  const r = z.object({ clases: z.array(uuid), modulo_estaba_en_borrador: z.boolean() }).parse(data);
  await auditar(yo, "publicar_modulo", `modulo:${moduloId}`, { clases_en_borrador: r.clases, modulo_en_borrador: r.modulo_estaba_en_borrador }, { estado: "publicada" });
  return { ok: true, datos: await versionesTras(moduloId, r.clases, r.modulo_estaba_en_borrador) };
}

// «Deshacer»: vuelven a borrador solo esas clases (y el módulo, si estaba en borrador)
export async function deshacerPublicarModulo(moduloId: string, claseIds: string[], moduloABorrador: boolean): Promise<Resultado<ModuloPublicado>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  const datos = z.object({ moduloId: uuid, ids: z.array(uuid).max(300), aBorrador: z.boolean() }).safeParse({ moduloId, ids: claseIds, aBorrador: moduloABorrador });
  if (!datos.success) return fallo("datos", NO_GUARDADO);
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("deshacer_publicar_modulo", { p_modulo: moduloId, p_clases: datos.data.ids, p_modulo_a_borrador: datos.data.aBorrador });
  if (error) return fallo("error", NO_GUARDADO);
  await auditar(yo, "deshacer_publicar_modulo", `modulo:${moduloId}`, { estado: "publicada" }, { clases_a_borrador: datos.data.ids, modulo_a_borrador: datos.data.aBorrador });
  return { ok: true, datos: await versionesTras(moduloId, datos.data.ids, datos.data.aBorrador) };
}

// ---------------------------------------------------------------------------------------------------------
// Editar desde el propio Classroom, sin ir al panel (Cristian, 2 nov): crear y borrar módulos, su portada y clases nuevas.
const aSlug = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "modulo";

// Módulo nuevo: en borrador (los alumnos no lo ven hasta «Visible»), al final, con el siguiente código M.. y un grupo
// «Clases» para poder añadirle clases. Abre una semana después del último en los dos planes.
export async function crearModulo(tituloNuevo: string): Promise<Resultado<{ id: string }>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  const datos = titulo.safeParse(tituloNuevo);
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? NO_GUARDADO);
  const supabase = await clienteServidor();
  const { data: mods } = await supabase.from("modulos").select("slug, codigo, orden, drip_membresia_semana, drip_completo_semana");
  const lista = mods ?? [];
  const n = Math.max(0, ...lista.map((m) => Number(/^M(\d+)$/.exec(m.codigo as string)?.[1] ?? 0))) + 1;
  const base = aSlug(datos.data);
  let slug = base;
  for (let i = 2; lista.some((m) => m.slug === slug); i++) slug = `${base}-${i}`;
  const fila = {
    slug, codigo: `M${String(n).padStart(2, "0")}`, titulo: datos.data, estado: "borrador",
    orden: Math.max(0, ...lista.map((m) => m.orden as number)) + 1,
    drip_membresia_semana: Math.max(1, ...lista.map((m) => m.drip_membresia_semana as number)) + 1,
    drip_completo_semana: Math.max(1, ...lista.map((m) => m.drip_completo_semana as number)) + 1,
  };
  const { data, error } = await supabase.from("modulos").insert(fila).select("id").single();
  if (error || !data) return fallo("error", NO_GUARDADO);
  await supabase.from("grupos").insert({ modulo_id: data.id, nombre: "Clases", orden: 1 });
  await auditar(yo, "crear_modulo", `modulo:${data.id}`, null, fila);
  return { ok: true, datos: { id: data.id as string } };
}

// Borrar un módulo y, en cascada, sus clases (con su contenido, progreso y notas). Si alguna clase tiene entregables
// de alumnos, no se borra: se avisa (la base de datos tampoco lo dejaría).
export async function borrarModulo(id: string, ver: string): Promise<Resultado> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  if (!z.object({ id: uuid, ver: version }).safeParse({ id, ver }).success) return fallo("datos", NO_GUARDADO);
  const supabase = await clienteServidor();
  const { data: antes } = await supabase.from("modulos").select("*").eq("id", id).maybeSingle();
  if (!antes) return fallo("no_existe", "Ese módulo ya no existe.");
  const { data: clases } = await supabase.from("clases").select("id, num, titulo").eq("modulo_id", id);
  const ids = (clases ?? []).map((c) => c.id as string);
  if (ids.length) {
    const { count } = await clienteAdmin().from("entregables").select("id", { count: "exact", head: true }).in("clase_id", ids);
    if (count) return fallo("con_entregables", `No se puede borrar: sus clases tienen ${count} ${count === 1 ? "entregable" : "entregables"} de alumnos. Ocúltalo en su lugar.`);
  }
  const { data, error } = await supabase.from("modulos").delete().eq("id", id).eq("actualizado_en", ver).select("id");
  if (error) return fallo("error", NO_GUARDADO);
  if (!data?.length) return fallo("conflicto", CONFLICTO);
  await auditar(yo, "borrar_modulo", `modulo:${id}`, { ...antes, clases }, null);
  return { ok: true, datos: undefined };
}

// Portada del módulo: la imagen que suba el equipo se pasa a WebP 1280×720 (bucket público «portadas», solo WebP de
// hasta 1 MB) y se guarda su URL. El nombre lleva la hora para que el navegador no enseñe la vieja de la caché.
export async function subirPortada(id: string, form: FormData): Promise<Resultado<{ portada: string }>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  const archivo = form.get("portada");
  if (!uuid.safeParse(id).success || !(archivo instanceof File)) return fallo("datos", NO_GUARDADO);
  if (!archivo.type.startsWith("image/")) return fallo("datos", "Sube una imagen (JPG, PNG o WebP).");
  if (archivo.size > 5 * 1024 * 1024) return fallo("datos", "La imagen pesa más de 5 MB.");
  let webp: Buffer;
  let webp640: Buffer;
  try {
    webp = await sharp(Buffer.from(await archivo.arrayBuffer())).rotate().resize(1280, 720, { fit: "cover" }).webp({ quality: 82 }).toBuffer();
    // Y la de 640 px (Cristian, 4 nov): el Classroom la usa en pantallas normales (Modulos.tsx, versiones)
    webp640 = await sharp(webp).resize(640, 360).webp({ quality: 80 }).toBuffer();
  } catch {
    return fallo("datos", "No hemos podido leer esa imagen. Prueba con otra.");
  }
  const nombre = `${id}-${Date.now()}.webp`;
  const ruta = `modulos/${nombre}`;
  const admin = clienteAdmin();
  const { error: e1 } = await admin.storage.from("portadas").upload(ruta, webp, { contentType: "image/webp", upsert: true });
  if (e1) return fallo("error", NO_GUARDADO);
  const { error: e2 } = await admin.storage.from("portadas").upload(`modulos/640/${nombre}`, webp640, { contentType: "image/webp", upsert: true });
  if (e2) return fallo("error", NO_GUARDADO);
  const portada = admin.storage.from("portadas").getPublicUrl(ruta).data.publicUrl;
  const supabase = await clienteServidor();
  const { data: antes } = await supabase.from("modulos").select("portada").eq("id", id).maybeSingle();
  const { error } = await supabase.from("modulos").update({ portada }).eq("id", id);
  if (error) return fallo("error", NO_GUARDADO);
  await auditar(yo, "portada_modulo", `modulo:${id}`, antes, { portada });
  return { ok: true, datos: { portada } };
}

// Clase nueva al final del módulo, en borrador y sin contenido: se rellena después en su página. Va en el último grupo
// o, si se escribe «Grupo nuevo» (Cristian, 6 nov: el panel no tenía cómo crear grupos), en un grupo nuevo al final.
export async function crearClase(moduloId: string, tituloNuevo: string, grupoNuevo = ""): Promise<Resultado<{ num: string }>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  const datos = z.object({ moduloId: uuid, titulo, grupo: z.union([z.literal(""), titulo]) })
    .safeParse({ moduloId, titulo: tituloNuevo, grupo: grupoNuevo.trim() });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? NO_GUARDADO);
  const supabase = await clienteServidor();
  const [{ data: clases }, { data: grupos }] = await Promise.all([
    supabase.from("clases").select("num, orden").eq("modulo_id", moduloId),
    supabase.from("grupos").select("id, orden").eq("modulo_id", moduloId).order("orden", { ascending: false }),
  ]);
  const plan = planClaseNueva((clases ?? []) as { num: string; orden: number }[], (grupos ?? []) as { orden: number }[]);
  let grupo = datos.data.grupo ? null : (grupos?.[0] ?? null);
  if (!grupo) {
    const nombre = datos.data.grupo || "Clases";
    ({ data: grupo } = await supabase.from("grupos").insert({ modulo_id: moduloId, nombre, orden: plan.ordenGrupo }).select("id, orden").single());
    if (grupo) await auditar(yo, "crear_grupo", `grupo:${grupo.id}`, null, { modulo_id: moduloId, nombre });
  }
  if (!grupo) return fallo("error", NO_GUARDADO);
  const num = plan.num;
  const fila = { modulo_id: moduloId, grupo_id: grupo.id, num, titulo: datos.data.titulo, tipo: "grabada", estado: "borrador", orden: plan.orden };
  const { data, error } = await supabase.from("clases").insert(fila).select("id").single();
  if (error || !data) return fallo("error", NO_GUARDADO);
  await auditar(yo, "crear_clase", `clase:${data.id}`, null, fila);
  return { ok: true, datos: { num } };
}
