// Datos del panel de contenido (§8.4). Se leen con la sesión del editor o admin: RLS (es_equipo) le deja ver
// todo, también lo oculto y los borradores. Quien llama ya pasó por exigirRol("editor", "admin").
// Entrega 4: el estado del módulo («Publicar módulo completo») y si cada clase tiene vídeo (filtro «Sin vídeo»).
import "server-only";
import type { ModuloArbol } from "@/lib/contenido/arbol";
import { clienteServidor } from "@/lib/supabase/servidor";

// clases_contenido es 1 a 1 con clases: según cómo lo vea PostgREST llega como objeto o como lista
const conVideo = (cc: unknown) => (Array.isArray(cc) ? cc[0] : cc as { bunny_video_id?: string | null } | null)?.bunny_video_id;

export async function leerArbol(): Promise<ModuloArbol[]> {
  const supabase = await clienteServidor();
  const [{ data: mods }, { data: grupos }, { data: clases }] = await Promise.all([
    supabase.from("modulos").select("id, slug, codigo, titulo, oculto, en_membresia, en_completo, drip_membresia_semana, drip_completo_semana, desbloqueo_fecha, es_bonus, estado, proximamente, actualizado_en").order("orden"),
    supabase.from("grupos").select("id, modulo_id, nombre").order("orden"),
    supabase.from("clases").select("id, grupo_id, num, titulo, estado, estado_produccion, solo_completo, actualizado_en, clases_contenido(bunny_video_id)").order("orden").limit(2000),
  ]);
  return (mods ?? []).map((m) => ({
    id: m.id, slug: m.slug, codigo: m.codigo, titulo: m.titulo, version: m.actualizado_en, esBonus: m.es_bonus, estado: m.estado,
    oculto: m.oculto, enMembresia: m.en_membresia, enCompleto: m.en_completo,
    dripMembresia: m.drip_membresia_semana, dripCompleto: m.drip_completo_semana, desbloqueoFecha: m.desbloqueo_fecha, proximamente: m.proximamente,
    grupos: (grupos ?? []).filter((g) => g.modulo_id === m.id).map((g) => ({
      id: g.id, nombre: g.nombre,
      clases: (clases ?? []).filter((c) => c.grupo_id === g.id).map((c) => ({
        id: c.id, num: c.num, titulo: c.titulo, estado: c.estado, estadoProduccion: c.estado_produccion, soloCompleto: c.solo_completo, version: c.actualizado_en,
        conVideo: Boolean(conVideo(c.clases_contenido)),
      })),
    })),
  }));
}
