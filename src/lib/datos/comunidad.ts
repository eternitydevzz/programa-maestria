// Comunidad real: las últimas publicaciones con sus comentarios y sus «me gusta», con la sesión del alumno (RLS: solo lee
// quien tiene la sección Comunidad abierta y el equipo). Las 50 más recientes, con las fijadas siempre arriba.
import "server-only";
import { aVista, type FilaComentario, type FilaMeGusta, type FilaPublicacion, type PublicacionVista } from "@/lib/comunidad/comunidad";
import type { Perfil } from "@/lib/dal";
import { firmarFotos } from "@/lib/datos/ranking";
import { esEquipo } from "@/lib/datos/secciones";
import { fotosDe } from "@/lib/foto-perfil";
import type { FilaRanking } from "@/lib/ranking";
import { clienteServidor } from "@/lib/supabase/servidor";

const LIMITE = 50;
const LIDERES = 5;

export type CabeceraComunidad = { miembros: number; activosHoy: number; lideres: { nombre: string; puntos: number; foto: string | null }[] };

// Datos reales de la cabecera y del lateral: miembros y activos hoy (resumen_comunidad) y los 5 primeros del ranking de
// 30 días con puntos (ranking('30d'), la misma función de la página Ranking: nombre corto, puntos y foto firmada)
export async function leerCabecera(): Promise<CabeceraComunidad> {
  const supabase = await clienteServidor();
  const [resumen, ranking] = await Promise.all([supabase.rpc("resumen_comunidad"), supabase.rpc("ranking", { p_periodo: "30d" })]);
  if (resumen.error || ranking.error) console.error("No se pudo leer la cabecera de la comunidad", resumen.error?.message ?? ranking.error?.message);
  const fila = ((resumen.data ?? []) as { miembros: number; activos_hoy: number }[])[0];
  const primeros = await firmarFotos(((ranking.data ?? []) as FilaRanking[]).filter((r) => r.puntos > 0).slice(0, LIDERES));
  const lideres = primeros.map((r) => ({ nombre: r.nombre, puntos: r.puntos, foto: r.foto_url }));
  return { miembros: fila?.miembros ?? 0, activosHoy: fila?.activos_hoy ?? 0, lideres };
}

// null = no se pudo leer (el muro avisa en vez de decir «no hay publicaciones»)
export async function leerComunidad(yo: Perfil): Promise<PublicacionVista[] | null> {
  const supabase = await clienteServidor();
  const { data: publicaciones, error } = await supabase.from("publicaciones")
    .select("id, autor_id, autor_nombre, como_equipo, categoria, titulo, texto, fijada, creada_en")
    .order("fijada", { ascending: false }).order("creada_en", { ascending: false }).limit(LIMITE);
  if (error) {
    console.error("No se pudo leer la comunidad", error.message);
    return null;
  }
  const ids = (publicaciones ?? []).map((p) => p.id);
  if (!ids.length) return [];
  const [comentarios, meGusta] = await Promise.all([
    supabase.from("comentarios").select("id, publicacion_id, autor_id, autor_nombre, como_equipo, texto, creada_en").in("publicacion_id", ids),
    supabase.from("me_gusta").select("publicacion_id, alumno_id").in("publicacion_id", ids),
  ]);
  if (comentarios.error || meGusta.error) console.error("No se pudieron leer comentarios o me gusta", comentarios.error?.message ?? meGusta.error?.message);
  const filasComentarios = (comentarios.data ?? []) as FilaComentario[];
  // Las fotos, solo de quien publica o comenta como sí mismo (lo del equipo lleva el logo)
  const fotos = await fotosDe([...(publicaciones ?? []), ...filasComentarios].filter((f) => !f.como_equipo).map((f) => f.autor_id));
  return aVista(
    { publicaciones: publicaciones as FilaPublicacion[], comentarios: filasComentarios, meGusta: (meGusta.data ?? []) as FilaMeGusta[], fotos },
    { id: yo.id, equipo: esEquipo(yo) },
  );
}
