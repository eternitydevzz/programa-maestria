// Directos (Fase 7): lo que ve el alumno del completo (sin el enlace de la sala: permiso por columna, migración 0901) y lo
// que ve el equipo en Panel → Directos (con el enlace y quién entró, por directos_equipo()). Con la sesión.
import "server-only";
import { CONFIG_POR_DEFECTO, ventana, type ConfigDirectos } from "@/lib/directos/horario";
import { clienteServidor } from "@/lib/supabase/servidor";

export type DirectoAlumno = {
  id: string; titulo: string; tipo: "semanal" | "especial"; host: string | null; inicio: string; duracion_min: number;
  descripcion: string | null; grabacion: boolean; modulo: { codigo: string; titulo: string } | null; asistido: boolean;
};

type Fila = Omit<DirectoAlumno, "grabacion" | "modulo" | "asistido"> & { grabacion_bunny_id: string | null; modulos: { codigo: string; titulo: string } | null };

// Los de los próximos 60 días y los pasados (para Grabaciones), con si el alumno ya entró
export async function leerDirectosAlumno(alumnoId: string): Promise<{ directos: DirectoAlumno[]; config: ConfigDirectos }> {
  const supabase = await clienteServidor();
  const hasta = new Date(Date.now() + 60 * 86_400_000).toISOString();
  const [lista, asist, cfg] = await Promise.all([
    supabase.from("directos").select("id, titulo, tipo, host, inicio, duracion_min, descripcion, grabacion_bunny_id, modulos(codigo, titulo)").lt("inicio", hasta).order("inicio").limit(400),
    supabase.from("asistencias_directo").select("directo_id").eq("alumno_id", alumnoId),
    supabase.rpc("ajustes_directos"),
  ]);
  if (lista.error) throw new Error(`No se pudieron leer los directos: ${lista.error.message}`);
  const fue = new Set((asist.data ?? []).map((a) => a.directo_id as string));
  return {
    directos: ((lista.data ?? []) as unknown as Fila[]).map((d) => ({
      id: d.id, titulo: d.titulo, tipo: d.tipo, host: d.host, inicio: d.inicio, duracion_min: d.duracion_min, descripcion: d.descripcion,
      grabacion: Boolean(d.grabacion_bunny_id), modulo: d.modulos, asistido: fue.has(d.id),
    })),
    config: { ...CONFIG_POR_DEFECTO, ...((cfg.data ?? {}) as Partial<ConfigDirectos>) },
  };
}

// El próximo directo (o el que está en vivo) para Inicio y Comunidad: sin el enlace de la sala. El Club no lee
// directos (RLS), así que le sale null.
export type DirectoProximo = Pick<DirectoAlumno, "id" | "titulo" | "tipo" | "inicio" | "duracion_min">;
export async function leerProximoDirecto(): Promise<DirectoProximo | null> {
  const supabase = await clienteServidor();
  const desde = new Date(Date.now() - 6 * 3_600_000).toISOString();
  const { data, error } = await supabase.from("directos").select("id, titulo, tipo, inicio, duracion_min").gt("inicio", desde).order("inicio").limit(6);
  if (error) throw new Error(`No se pudo leer el próximo directo: ${error.message}`);
  return ((data ?? []) as DirectoProximo[]).find((d) => ventana(d.inicio, d.duracion_min) !== "terminado") ?? null;
}

export type DirectoEquipo = {
  id: string; titulo: string; tipo: "semanal" | "especial"; host: string | null; inicio: string; duracion_min: number; enlace_sala: string | null;
  modulo_id: string | null; grabacion_bunny_id: string | null; descripcion: string | null; entraron: number;
};

export async function leerDirectosEquipo(): Promise<{ directos: DirectoEquipo[]; enlacePorDefecto: string | null; modulos: { id: string; codigo: string; titulo: string }[] }> {
  const supabase = await clienteServidor();
  const desde = new Date(Date.now() - 90 * 86_400_000).toISOString();
  const hasta = new Date(Date.now() + 120 * 86_400_000).toISOString();
  const [lista, cfg, modulos] = await Promise.all([
    supabase.rpc("directos_equipo", { p_desde: desde, p_hasta: hasta }),
    supabase.from("ajustes").select("valor").eq("clave", "directos").maybeSingle(),
    supabase.from("modulos").select("id, codigo, titulo").order("orden"),
  ]);
  if (lista.error) throw new Error(`No se pudieron leer los directos: ${lista.error.message}`);
  return {
    directos: (lista.data ?? []) as DirectoEquipo[],
    enlacePorDefecto: ((cfg.data?.valor ?? {}) as { enlace_sala?: string | null }).enlace_sala ?? null,
    modulos: (modulos.data ?? []) as { id: string; codigo: string; titulo: string }[],
  };
}

// Respuestas de «¿Qué te gustaría ver en esta clase?» de una sesión (el equipo las lee antes de empezar)
export async function leerRespuestas(directoId: string): Promise<{ nombre: string; que_quiere_ver: string; fecha: string }[]> {
  const supabase = await clienteServidor();
  const { data } = await supabase.from("asistencias_directo").select("que_quiere_ver, fecha, perfiles(nombre)").eq("directo_id", directoId).order("fecha");
  type R = { que_quiere_ver: string; fecha: string; perfiles: { nombre: string } | null };
  return ((data ?? []) as unknown as R[]).map((r) => ({ nombre: r.perfiles?.nombre ?? "—", que_quiere_ver: r.que_quiere_ver, fecha: r.fecha }));
}
