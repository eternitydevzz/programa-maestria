"use server";
// Acciones del editor de clase por pestañas (Fase 3 · entrega 2, plan técnico §7): solo editor y admin.
// Mismas reglas que las del árbol (contenido.ts): Zod, sesión del usuario (RLS «editor y admin escriben»), auditoría
// con antes y después, «conflicto» si otra persona guardó antes (actualizado_en) y updateTag('contenido') al acabar.
import { randomUUID } from "node:crypto";
import { updateTag } from "next/cache";
import { z } from "zod";
import { leerContenidoSeguro, type ContenidoClase } from "@/lib/clase/contenido";
import {
  esquemaArchivo, esquemaCambiosContenido, esquemaDatosClase, esquemaSkill, rutaArchivo,
  type CambiosContenido, type CambiosDatosClase, type SkillEditor,
} from "@/lib/contenido/editor";
import { perfilParaAccion, type Perfil } from "@/lib/dal";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

const SIN_PERMISO = "Solo el equipo de contenido puede cambiar esto.";
const NO_GUARDADO = "No hemos podido guardar el cambio. Inténtalo de nuevo.";
const CONFLICTO = "Otra persona cambió esta clase hace un momento. Recarga la página para ver su cambio.";
const BUCKET = "archivos-clase";

const uuid = z.uuid();
const version = z.string().min(10).max(40);
const primerError = (e: z.ZodError) => e.issues[0]?.message ?? NO_GUARDADO;

async function auditar(yo: Perfil, accion: string, objeto: string, antes: unknown, despues: unknown) {
  updateTag("contenido");
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion, objeto, antes, despues });
}

// ---------------------------------------------------------------------------------------------------------
// Leer todo lo que edita el editor (con la sesión: RLS deja al equipo ver también los borradores)
export type ArchivoEditor = { id: string; nombre: string; tipo: string; tamano: number };
export type RecursoEditor = { id: string; slug: string; titulo: string; tipo: string };
export type DatosEditor = {
  clase: { tipo: string; activo: string | null; duracion: number | null; estado: string; version: string };
  contenido: ContenidoClase;
  versionContenido: string | null;           // null = la clase todavía no tiene fila de contenido
  skills: (SkillEditor & { id: string })[];
  archivos: ArchivoEditor[];
  relacionados: RecursoEditor[];
  destacada: { esta: boolean; puede: boolean };   // «Destacar en Inicio»: si es la destacada y si este usuario (admin) puede elegirla
};
const VACIO: ContenidoClase = { resumen: null, transcripcion: null, checklist: [], diagrama: null, prompts: [], tu_tarea: null, rubrica: [], bunny_video_id: null };

export async function leerClaseEditor(claseId: string): Promise<Resultado<DatosEditor>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  if (!uuid.safeParse(claseId).success) return fallo("datos", "Esa clase no existe.");
  const supabase = await clienteServidor();
  const [clase, contenido, skills, archivos, rel, destacada] = await Promise.all([
    supabase.from("clases").select("tipo, activo, duracion_min, estado, actualizado_en").eq("id", claseId).maybeSingle(),
    supabase.from("clases_contenido").select("bunny_video_id, resumen, transcripcion, checklist, diagrama, prompts, tu_tarea, rubrica, actualizado_en").eq("clase_id", claseId).maybeSingle(),
    supabase.from("skills").select("id, nombre, descripcion, formato, skill_md, texto_pegar").eq("clase_id", claseId).order("orden"),
    supabase.from("archivos").select("id, nombre, tipo, tamano").eq("clase_id", claseId).order("orden"),
    supabase.from("clase_recursos").select("orden, recursos(id, slug, titulo, tipo)").eq("clase_id", claseId).order("orden"),
    supabase.rpc("clase_destacada"),
  ]);
  if (clase.error || contenido.error || skills.error || archivos.error || rel.error) return fallo("error", "No hemos podido abrir la clase. Recarga la página.");
  if (!clase.data) return fallo("no_existe", "Esa clase ya no existe.");
  return {
    ok: true,
    datos: {
      clase: { tipo: clase.data.tipo, activo: clase.data.activo, duracion: clase.data.duracion_min, estado: clase.data.estado, version: clase.data.actualizado_en },
      contenido: leerContenidoSeguro(contenido.data) ?? VACIO,
      versionContenido: (contenido.data?.actualizado_en as string | undefined) ?? null,
      skills: (skills.data ?? []) as DatosEditor["skills"],
      archivos: (archivos.data ?? []) as ArchivoEditor[],
      relacionados: ((rel.data ?? []) as unknown as { recursos: RecursoEditor | null }[]).map((r) => r.recursos).filter((r): r is RecursoEditor => Boolean(r)),
      destacada: { esta: destacada.data === claseId, puede: yo.rol === "admin" },
    },
  };
}

// ---------------------------------------------------------------------------------------------------------
// Datos de la clase (pestaña Datos y «Publicar»): solo completo, estado de producción, tipo, activo, duración y estado
const COLUMNA: Record<keyof CambiosDatosClase, string> = {
  soloCompleto: "solo_completo", estadoProduccion: "estado_produccion", tipo: "tipo", activo: "activo", duracion: "duracion_min", publicada: "estado",
};

export async function guardarClase(id: string, ver: string, cambios: CambiosDatosClase): Promise<Resultado<{ version: string }>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  const datos = z.object({ id: uuid, ver: version, cambios: esquemaDatosClase }).safeParse({ id, ver, cambios });
  if (!datos.success) return fallo("datos", primerError(datos.error));
  const fila = Object.fromEntries(Object.entries(datos.data.cambios).map(([k, v]) => [
    COLUMNA[k as keyof CambiosDatosClase], k === "publicada" ? (v ? "publicada" : "borrador") : v,
  ]));
  if (!Object.keys(fila).length) return { ok: true, datos: { version: ver } };
  const supabase = await clienteServidor();
  const { data: antes } = await supabase.from("clases").select(Object.keys(fila).join(", ")).eq("id", id).maybeSingle();
  const { data, error } = await supabase.from("clases").update(fila).eq("id", id).eq("actualizado_en", ver).select("actualizado_en").maybeSingle();
  if (error) return fallo("error", NO_GUARDADO);
  if (!data) return antes ? fallo("conflicto", CONFLICTO) : fallo("no_existe", "Esa clase ya no existe.");
  await auditar(yo, "guardar_clase", `clase:${id}`, antes, fila);
  return { ok: true, datos: { version: data.actualizado_en as string } };
}

// ---------------------------------------------------------------------------------------------------------
// Contenido (vídeo, rúbrica, tarea, transcripción, resumen, checklist, diagrama y prompts): solo los bloques cambiados.
// ver = null: la clase aún no tenía contenido → se crea la fila (si otra persona la creó antes, «conflicto»).
export async function guardarContenido(claseId: string, ver: string | null, cambios: CambiosContenido): Promise<Resultado<{ version: string }>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  const datos = z.object({ claseId: uuid, ver: version.nullable(), cambios: esquemaCambiosContenido }).safeParse({ claseId, ver, cambios });
  if (!datos.success) return fallo("datos", primerError(datos.error));
  const fila = datos.data.cambios;
  if (!Object.keys(fila).length && ver) return { ok: true, datos: { version: ver } };
  const supabase = await clienteServidor();
  const columnas = Object.keys(fila).join(", ") || "clase_id";
  const { data: antes } = await supabase.from("clases_contenido").select(columnas).eq("clase_id", claseId).maybeSingle();
  const r = ver
    ? await supabase.from("clases_contenido").update(fila).eq("clase_id", claseId).eq("actualizado_en", ver).select("actualizado_en").maybeSingle()
    : await supabase.from("clases_contenido").insert({ clase_id: claseId, ...fila }).select("actualizado_en").maybeSingle();
  if (r.error) return r.error.code === "23505" ? fallo("conflicto", CONFLICTO) : r.error.code === "23503" ? fallo("no_existe", "Esa clase ya no existe.") : fallo("error", NO_GUARDADO);
  if (!r.data) return fallo("conflicto", CONFLICTO);
  // La transcripción puede ser muy larga: en la auditoría queda solo su tamaño
  const resumir = (o: unknown) => o && typeof o === "object" && "transcripcion" in o
    ? { ...o, transcripcion: `(${String((o as { transcripcion: unknown }).transcripcion ?? "").length} caracteres)` } : o;
  await auditar(yo, "guardar_contenido", `clase:${claseId}`, resumir(antes), resumir(fila));
  return { ok: true, datos: { version: r.data.actualizado_en as string } };
}

// ---------------------------------------------------------------------------------------------------------
// Skills de la clase: la lista entera, en su orden. Las que ya no están se borran.
export async function guardarSkills(claseId: string, skills: SkillEditor[]): Promise<Resultado<{ id: string }[]>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  const datos = z.object({ claseId: uuid, skills: z.array(esquemaSkill).max(20, "Como mucho 20 skills.") }).safeParse({ claseId, skills });
  if (!datos.success) return fallo("datos", primerError(datos.error));
  const supabase = await clienteServidor();
  const { data: antes, error: e0 } = await supabase.from("skills").select("id, nombre, formato").eq("clase_id", claseId).order("orden");
  if (e0) return fallo("error", NO_GUARDADO);
  // Un id que no es de esta clase se trata como skill nueva (así no se puede mover la skill de otra clase)
  const suyas = new Set((antes ?? []).map((s) => s.id as string));
  const filas = datos.data.skills.map((s, i) => ({ ...s, id: s.id && suyas.has(s.id) ? s.id : randomUUID(), clase_id: claseId, orden: i }));
  const quedan = new Set(filas.map((f) => f.id));
  const fuera = (antes ?? []).map((s) => s.id as string).filter((id) => !quedan.has(id));
  if (fuera.length) {
    const { error } = await supabase.from("skills").delete().eq("clase_id", claseId).in("id", fuera);
    if (error) return fallo("error", NO_GUARDADO);
  }
  if (filas.length) {
    const { error } = await supabase.from("skills").upsert(filas);
    if (error) return fallo("error", NO_GUARDADO);
  }
  await auditar(yo, "guardar_skills", `clase:${claseId}`, antes, filas.map((f) => ({ id: f.id, nombre: f.nombre, formato: f.formato })));
  return { ok: true, datos: filas.map((f) => ({ id: f.id })) };
}

// ---------------------------------------------------------------------------------------------------------
// Relacionados: buscar recursos (copiados de la Biblioteca) y guardar la lista de la clase en su orden
export async function buscarRecursos(q: string): Promise<Resultado<RecursoEditor[]>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  const texto = z.string().trim().max(100).safeParse(q);
  if (!texto.success) return fallo("datos", "Busca con menos de 100 letras.");
  const supabase = await clienteServidor();
  let consulta = supabase.from("recursos").select("id, slug, titulo, tipo").order("titulo").limit(20);
  // Comodines de ilike escapados: lo que escribe el editor se busca tal cual
  if (texto.data) consulta = consulta.ilike("titulo", `%${texto.data.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
  const { data, error } = await consulta;
  if (error) return fallo("error", "No hemos podido buscar. Inténtalo de nuevo.");
  return { ok: true, datos: (data ?? []) as RecursoEditor[] };
}

export async function guardarRelacionados(claseId: string, recursoIds: string[]): Promise<Resultado> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  const datos = z.object({ claseId: uuid, ids: z.array(uuid).max(12, "Como mucho 12 relacionados.") }).safeParse({ claseId, ids: recursoIds });
  if (!datos.success) return fallo("datos", primerError(datos.error));
  const ids = [...new Set(datos.data.ids)];
  const supabase = await clienteServidor();
  const { data: antes } = await supabase.from("clase_recursos").select("recurso_id").eq("clase_id", claseId).order("orden");
  const { error: e1 } = await supabase.from("clase_recursos").delete().eq("clase_id", claseId);
  if (e1) return fallo("error", NO_GUARDADO);
  if (ids.length) {
    const { error } = await supabase.from("clase_recursos").insert(ids.map((recurso_id, orden) => ({ clase_id: claseId, recurso_id, orden })));
    if (error) {
      // Se borró la lista vieja: se intenta dejar como estaba antes de responder con el error
      if (antes?.length) await supabase.from("clase_recursos").insert(antes.map((a, orden) => ({ clase_id: claseId, recurso_id: a.recurso_id, orden })));
      return fallo("error", NO_GUARDADO);
    }
  }
  await auditar(yo, "guardar_relacionados", `clase:${claseId}`, (antes ?? []).map((a) => a.recurso_id), ids);
  return { ok: true, datos: undefined };
}

// ---------------------------------------------------------------------------------------------------------
// Archivos: el navegador sube directo a Storage con una URL firmada (no pasa por el servidor: en Vercel una función no
// recibe más de 4,5 MB) y después registrarArchivo comprueba que está y crea la fila con el tamaño real.
export async function prepararSubida(claseId: string, archivo: { nombre: string; tipo: string; tamano: number }): Promise<Resultado<{ url: string; ruta: string }>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  const datos = z.object({ claseId: uuid, archivo: esquemaArchivo }).safeParse({ claseId, archivo });
  if (!datos.success) return fallo("datos", primerError(datos.error));
  const supabase = await clienteServidor();
  const { data: clase } = await supabase.from("clases").select("id").eq("id", claseId).maybeSingle(); // RLS: solo el equipo la ve en borrador
  if (!clase) return fallo("no_existe", "Esa clase ya no existe.");
  const ruta = rutaArchivo(claseId, randomUUID().slice(0, 8), datos.data.archivo.nombre);
  const { data, error } = await clienteAdmin().storage.from(BUCKET).createSignedUploadUrl(ruta);
  if (error || !data) return fallo("error", "No hemos podido preparar la subida. Inténtalo de nuevo.");
  return { ok: true, datos: { url: data.signedUrl, ruta } };
}

export async function registrarArchivo(claseId: string, ruta: string, nombre: string): Promise<Resultado<ArchivoEditor>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  const datos = z.object({ claseId: uuid, ruta: z.string().max(300), nombre: z.string().trim().min(1).max(120) }).safeParse({ claseId, ruta, nombre });
  // La ruta tiene que ser de esta clase (no se puede registrar el archivo de otra)
  if (!datos.success || !datos.data.ruta.startsWith(`clase/${claseId}/`)) return fallo("datos", NO_GUARDADO);
  const admin = clienteAdmin();
  const carpeta = datos.data.ruta.slice(0, datos.data.ruta.lastIndexOf("/"));
  const { data: lista } = await admin.storage.from(BUCKET).list(carpeta, { search: datos.data.ruta.slice(carpeta.length + 1) });
  const obj = lista?.find((o) => `${carpeta}/${o.name}` === datos.data.ruta);
  const tamano = Number(obj?.metadata?.size ?? 0);
  if (!obj || !tamano) return fallo("error", "El archivo no llegó a subirse. Inténtalo de nuevo.");
  const tipo = String(obj.metadata?.mimetype ?? "application/octet-stream").slice(0, 120);
  const supabase = await clienteServidor();
  const { data: ultimo } = await supabase.from("archivos").select("orden").eq("clase_id", claseId).order("orden", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await supabase.from("archivos")
    .insert({ clase_id: claseId, nombre: datos.data.nombre, ruta: datos.data.ruta, tipo, tamano, orden: ((ultimo?.orden as number | undefined) ?? -1) + 1 })
    .select("id, nombre, tipo, tamano").single();
  if (error || !data) {
    await admin.storage.from(BUCKET).remove([datos.data.ruta]);
    return fallo("error", NO_GUARDADO);
  }
  await auditar(yo, "subir_archivo", `clase:${claseId}`, null, { nombre: data.nombre, ruta: datos.data.ruta, tamano });
  return { ok: true, datos: data as ArchivoEditor };
}

export async function borrarArchivo(id: string): Promise<Resultado> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  if (!uuid.safeParse(id).success) return fallo("datos", NO_GUARDADO);
  const supabase = await clienteServidor();
  const { data: antes } = await supabase.from("archivos").select("clase_id, nombre, ruta").eq("id", id).maybeSingle();
  if (!antes) return fallo("no_existe", "Ese archivo ya no existe.");
  const { error } = await supabase.from("archivos").delete().eq("id", id);
  if (error) return fallo("error", NO_GUARDADO);
  await clienteAdmin().storage.from(BUCKET).remove([antes.ruta as string]);
  await auditar(yo, "borrar_archivo", `clase:${antes.clase_id}`, antes, null);
  return { ok: true, datos: undefined };
}

// ---------------------------------------------------------------------------------------------------------
// «Destacar en Inicio» (entrega 4; Cristian, 30 oct): solo el admin. Se guarda por id en ajustes.clase_destacada (RLS
// «admin escribe ajustes»); el alumno la lee con clase_destacada() y, si no le toca verla, Inicio enseña la de por defecto.
export async function destacarClase(claseId: string): Promise<Resultado> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin elige la clase destacada.");
  if (!uuid.safeParse(claseId).success) return fallo("datos", NO_GUARDADO);
  const supabase = await clienteServidor();
  const { data: clase } = await supabase.from("clases").select("id").eq("id", claseId).maybeSingle();
  if (!clase) return fallo("no_existe", "Esa clase ya no existe.");
  const { data: antes } = await supabase.from("ajustes").select("valor").eq("clave", "clase_destacada").maybeSingle();
  const { error } = await supabase.from("ajustes").upsert({ clave: "clase_destacada", valor: { clase_id: claseId } });
  if (error) return fallo("error", NO_GUARDADO);
  await auditar(yo, "destacar_clase", "ajustes:clase_destacada", antes?.valor ?? null, { clase_id: claseId });
  return { ok: true, datos: undefined };
}
