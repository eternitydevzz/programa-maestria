// Comunidad real: las últimas publicaciones con sus comentarios y sus «me gusta», con la sesión del alumno (RLS: solo lee
// quien tiene la sección Comunidad abierta y el equipo). Las 50 más recientes, con las fijadas siempre arriba.
import "server-only";
import { aVista, type FilaComentario, type FilaMeGusta, type FilaPublicacion, type PublicacionVista } from "@/lib/comunidad/comunidad";
import type { Perfil } from "@/lib/dal";
import { esEquipo } from "@/lib/datos/secciones";
import { clienteServidor } from "@/lib/supabase/servidor";

const LIMITE = 50;
const LIDERES = 5;

export type CabeceraComunidad = { miembros: number; activosHoy: number; lideres: { nombre: string; puntos: number }[] };

// Datos reales de la cabecera y del lateral: miembros y activos hoy (resumen_comunidad) y los 5 primeros del ranking de
// 30 días con puntos (ranking('30d'), la misma función de la página Ranking: solo nombre corto y puntos)
export async function leerCabecera(): Promise<CabeceraComunidad> {
  const supabase = await clienteServidor();
  const [resumen, ranking] = await Promise.all([supabase.rpc("resumen_comunidad"), supabase.rpc("ranking", { p_periodo: "30d" })]);
  if (resumen.error || ranking.error) console.error("No se pudo leer la cabecera de la comunidad", resumen.error?.message ?? ranking.error?.message);
  const fila = ((resumen.data ?? []) as { miembros: number; activos_hoy: number }[])[0];
  const lideres = ((ranking.data ?? []) as { nombre: string; puntos: number }[])
    .filter((r) => r.puntos > 0).slice(0, LIDERES).map((r) => ({ nombre: r.nombre, puntos: r.puntos }));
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
  return aVista(
    { publicaciones: publicaciones as FilaPublicacion[], comentarios: (comentarios.data ?? []) as FilaComentario[], meGusta: (meGusta.data ?? []) as FilaMeGusta[] },
    { id: yo.id, equipo: esEquipo(yo) },
  );
}
