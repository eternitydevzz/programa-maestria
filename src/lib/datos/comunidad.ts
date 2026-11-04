// Comunidad real: las últimas publicaciones con sus comentarios y sus «me gusta», con la sesión del alumno (RLS: solo lee
// quien tiene la sección Comunidad abierta y el equipo). Las 50 más recientes, con las fijadas siempre arriba.
import "server-only";
import { catalogoDe } from "@/lib/datos/comun";
import { leerClassroom } from "@/lib/datos/programa";
import { clienteAdmin } from "@/lib/supabase/admin";
import { aLideres, aVista, type ClaseAdjunta, type ClaseElegible, type Lider, type ListaLideres, type FilaComentario, type FilaMeGusta, type FilaPublicacion, type PublicacionVista } from "@/lib/comunidad/comunidad";
import type { Perfil } from "@/lib/dal";
import { firmarFotos } from "@/lib/datos/ranking";
import { esEquipo } from "@/lib/datos/secciones";
import { fotosDe } from "@/lib/foto-perfil";
import type { FilaRanking } from "@/lib/ranking";
import { clienteServidor } from "@/lib/supabase/servidor";

const LIMITE = 50;
const LIDERES = 5;

export type CabeceraComunidad = { miembros: number; activosHoy: number; treinta: ListaLideres; siempre: ListaLideres };

// Solo se firman las fotos que se van a enseñar: los primeros y mi fila
async function lista(filas: FilaRanking[]): Promise<ListaLideres> {
  const l = aLideres(filas, LIDERES);
  const visibles = filas.filter((f) => f.puntos > 0 && (f.puesto <= (l.primeros.at(-1)?.puesto ?? 0) || f.soy_yo));
  // ruta del bucket → URL firmada (por ruta y no por puesto: con empates dos filas comparten puesto)
  const firmadas = new Map((await firmarFotos(visibles)).map((f, i) => [visibles[i]!.foto_url, f.foto_url]));
  const conFoto = (x: Lider): Lider => ({ ...x, foto: (x.foto && firmadas.get(x.foto)) || null });
  return { primeros: l.primeros.map(conFoto), yo: l.yo ? conFoto(l.yo) : null };
}

// Datos reales de la cabecera y del lateral: miembros y activos hoy (resumen_comunidad) y los Líderes de 30 días y de
// siempre (ranking('30d') y ranking('siempre'), la misma función de la página Ranking: nombre corto, puntos, foto y soy_yo)
export async function leerCabecera(): Promise<CabeceraComunidad> {
  const supabase = await clienteServidor();
  const [resumen, r30, rSiempre] = await Promise.all([
    supabase.rpc("resumen_comunidad"), supabase.rpc("ranking", { p_periodo: "30d" }), supabase.rpc("ranking", { p_periodo: "siempre" }),
  ]);
  const error = resumen.error ?? r30.error ?? rSiempre.error;
  if (error) console.error("No se pudo leer la cabecera de la comunidad", error.message);
  const fila = ((resumen.data ?? []) as { miembros: number; activos_hoy: number }[])[0];
  const [treinta, siempre] = await Promise.all([lista((r30.data ?? []) as FilaRanking[]), lista((rSiempre.data ?? []) as FilaRanking[])]);
  return { miembros: fila?.miembros ?? 0, activosHoy: fila?.activos_hoy ?? 0, treinta, siempre };
}

// Clases para adjuntar (Cristian, 4 nov). mapa: todas las del catálogo de quien mira (si no la ve, no se pinta);
// elegibles: las que puede abrir ya (módulos abiertos, no «Próximamente», publicadas y de su plan), para el selector.
export async function clasesComunidad(yo: Perfil): Promise<{ mapa: Record<string, ClaseAdjunta>; elegibles: ClaseElegible[] }> {
  const [cat, classroom] = await Promise.all([catalogoDe(yo), leerClassroom(yo)]);
  const modulos = new Map(cat.modulos.map((m) => [m.id, m]));
  const abiertos = new Set(classroom.filter((m) => m.abierto && !m.proximamente && !m.borrador).map((m) => m.id));
  const club = yo.plan === "membresia" && !esEquipo(yo);
  const mapa: Record<string, ClaseAdjunta> = {};
  const elegibles: ClaseElegible[] = [];
  for (const c of cat.clases) {
    const m = modulos.get(c.modulo_id);
    if (!m) continue;
    const adjunta = { href: `/classroom/${m.slug}/${c.num}`, etiqueta: `${m.titulo} · Clase ${c.num}`, titulo: c.titulo };
    mapa[c.id] = adjunta;
    if (abiertos.has(m.id) && c.estado === "publicada" && !(club && c.solo_completo)) elegibles.push({ ...adjunta, id: c.id, modulo: m.titulo });
  }
  return { mapa, elegibles };
}

// Las imágenes de la comunidad, firmadas 1 hora (bucket privado «comunidad»). Solo las de la carpeta de su autor.
async function firmarImagenes(filas: { autor_id: string; imagenes: string[] }[]): Promise<Record<string, string>> {
  const rutas = [...new Set(filas.flatMap((f) => (f.imagenes ?? []).filter((r) => r.startsWith(`${f.autor_id}/`))))];
  if (!rutas.length) return {};
  const { data, error } = await clienteAdmin().storage.from("comunidad").createSignedUrls(rutas, 3600);
  if (error) console.error("No se pudieron firmar las imágenes de la comunidad", error.message);
  return Object.fromEntries((data ?? []).flatMap((d) => (d.path && d.signedUrl && !d.error ? [[d.path, d.signedUrl]] : [])));
}

// null = no se pudo leer (el muro avisa en vez de decir «no hay publicaciones»)
// clases: el mapa de clasesComunidad (se pasa la promesa para leer las dos cosas a la vez)
export async function leerComunidad(yo: Perfil, clasesP: Promise<Record<string, ClaseAdjunta>> | Record<string, ClaseAdjunta> = {}): Promise<PublicacionVista[] | null> {
  const supabase = await clienteServidor();
  const { data: publicaciones, error } = await supabase.from("publicaciones")
    .select("id, autor_id, autor_nombre, como_equipo, categoria, titulo, texto, fijada, creada_en, imagenes, clase_id, enlace")
    .order("fijada", { ascending: false }).order("creada_en", { ascending: false }).limit(LIMITE);
  if (error) {
    console.error("No se pudo leer la comunidad", error.message);
    return null;
  }
  const ids = (publicaciones ?? []).map((p) => p.id);
  if (!ids.length) return [];
  const [comentarios, meGusta] = await Promise.all([
    supabase.from("comentarios").select("id, publicacion_id, autor_id, autor_nombre, como_equipo, texto, creada_en, imagenes, clase_id, enlace").in("publicacion_id", ids),
    supabase.from("me_gusta").select("publicacion_id, alumno_id").in("publicacion_id", ids),
  ]);
  if (comentarios.error || meGusta.error) console.error("No se pudieron leer comentarios o me gusta", comentarios.error?.message ?? meGusta.error?.message);
  const filasComentarios = (comentarios.data ?? []) as FilaComentario[];
  // Las fotos, solo de quien publica o comenta como sí mismo (lo del equipo lleva el logo)
  const filasPublicaciones = publicaciones as FilaPublicacion[];
  const [fotos, imagenes, clases] = await Promise.all([
    fotosDe([...filasPublicaciones, ...filasComentarios].filter((f) => !f.como_equipo).map((f) => f.autor_id)),
    firmarImagenes([...filasPublicaciones, ...filasComentarios]),
    Promise.resolve(clasesP).catch(() => ({})),   // sin catálogo, el muro sale igual (sin las tarjetas de clase)
  ]);
  return aVista(
    { publicaciones: filasPublicaciones, comentarios: filasComentarios, meGusta: (meGusta.data ?? []) as FilaMeGusta[], fotos, imagenes, clases },
    { id: yo.id, equipo: esEquipo(yo) },
  );
}
