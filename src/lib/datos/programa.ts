// Lecturas del programa para el alumno, con su sesión (RLS decide qué ve). Lo de cada alumno no se cachea
// en el servidor (plan técnico §6): depende de su plan, su drip y su progreso.
import "server-only";
import type { Perfil } from "@/lib/dal";
import { clienteServidor } from "@/lib/supabase/servidor";

export type Candado = null | { motivo: "plan" } | { motivo: "tiempo"; abre: string };

export type ModuloTarjeta = {
  id: string;
  slug: string;
  codigo: string;
  titulo: string;
  fase: number | null;
  portada: string | null;
  orden: number;
  esBonus: boolean;
  enlace: string | null;
  abierto: boolean;
  abre: string | null;          // fecha de apertura según su drip (null si es bonus)
  clasesPlan: number;           // clases que cuenta su plan (sin las «solo completo» en el Club)
  clasesTotal: number;
  hechas: number;
};

export type ClaseLista = { id: string; num: string; titulo: string; tipo: string; soloCompleto: boolean; grupo: string; hecha: boolean; candado: Candado };

type FilaModulo = { id: string; slug: string; codigo: string; titulo: string; fase: number | null; portada: string | null; orden: number; es_bonus: boolean; enlace: string | null };
type FilaClase = { id: string; modulo_id: string; num: string; titulo: string; tipo: string; solo_completo: boolean; orden: number; grupos: { nombre: string; orden: number } | null };

type Apertura = { modulo_id: string; abierto: boolean; abre: string | null };

async function aperturas(): Promise<Map<string, Apertura>> {
  const supabase = await clienteServidor();
  const { data } = await supabase.rpc("apertura_modulos");
  return new Map(((data ?? []) as Apertura[]).map((a) => [a.modulo_id, a]));
}

async function hechasDe(yo: Perfil): Promise<Set<string>> {
  const supabase = await clienteServidor();
  const { data } = await supabase.from("progreso").select("clase_id").eq("alumno_id", yo.id);
  return new Set((data ?? []).map((p) => p.clase_id as string));
}

export async function leerClassroom(yo: Perfil): Promise<ModuloTarjeta[]> {
  const supabase = await clienteServidor();
  const [{ data: modulos }, { data: clases }, aps, hechas] = await Promise.all([
    supabase.from("modulos").select("id, slug, codigo, titulo, fase, portada, orden, es_bonus, enlace").order("orden"),
    supabase.from("clases").select("id, modulo_id, solo_completo"),
    aperturas(),
    hechasDe(yo),
  ]);
  const club = yo.plan === "membresia";
  return ((modulos ?? []) as FilaModulo[]).map((m) => {
    const suyas = (clases ?? []).filter((c) => c.modulo_id === m.id);
    const delPlan = suyas.filter((c) => !(club && c.solo_completo));
    const ap = aps.get(m.id);
    return {
      id: m.id, slug: m.slug, codigo: m.codigo, titulo: m.titulo, fase: m.fase, portada: m.portada, orden: m.orden,
      esBonus: m.es_bonus, enlace: m.enlace,
      abierto: m.es_bonus ? true : Boolean(ap?.abierto),
      abre: m.es_bonus ? null : (ap?.abre ?? null),
      clasesPlan: delPlan.length, clasesTotal: suyas.length,
      hechas: delPlan.filter((c) => hechas.has(c.id as string)).length,
    };
  });
}

export async function leerModulo(yo: Perfil, slug: string): Promise<{ modulo: ModuloTarjeta; clases: ClaseLista[] } | null> {
  const supabase = await clienteServidor();
  const { data: m } = await supabase.from("modulos").select("id, slug, codigo, titulo, fase, portada, orden, es_bonus, enlace").eq("slug", slug).maybeSingle();
  if (!m) return null;
  const [{ data: clases }, aps, hechas] = await Promise.all([
    supabase.from("clases").select("id, modulo_id, num, titulo, tipo, solo_completo, orden, grupos(nombre, orden)").eq("modulo_id", m.id).order("orden"),
    aperturas(),
    hechasDe(yo),
  ]);
  const club = yo.plan === "membresia";
  const ap = aps.get(m.id);
  const abierto = Boolean(ap?.abierto);
  const lista: ClaseLista[] = ((clases ?? []) as unknown as FilaClase[]).map((c) => ({
    id: c.id, num: c.num, titulo: c.titulo, tipo: c.tipo, soloCompleto: c.solo_completo, grupo: c.grupos?.nombre ?? "",
    hecha: hechas.has(c.id),
    // Misma regla que motivo_candado() en la base de datos: plan primero, después el tiempo
    candado: club && c.solo_completo ? { motivo: "plan" } : !abierto && ap?.abre ? { motivo: "tiempo", abre: ap.abre } : null,
  }));
  const delPlan = lista.filter((c) => !(club && c.soloCompleto));
  const fila = m as FilaModulo;
  return {
    modulo: {
      id: fila.id, slug: fila.slug, codigo: fila.codigo, titulo: fila.titulo, fase: fila.fase, portada: fila.portada, orden: fila.orden,
      esBonus: fila.es_bonus, enlace: fila.enlace, abierto, abre: ap?.abre ?? null,
      clasesPlan: delPlan.length, clasesTotal: lista.length, hechas: delPlan.filter((c) => c.hecha).length,
    },
    clases: lista,
  };
}

// Contenido protegido de una clase: RLS solo lo devuelve si clase_visible() (si no, null)
export async function leerContenido(claseId: string) {
  const supabase = await clienteServidor();
  const { data } = await supabase.from("clases_contenido").select("bunny_video_id, resumen, checklist, prompts, tu_tarea").eq("clase_id", claseId).maybeSingle();
  return data;
}

export type Avance = { hechas: number; total: number; proximo: { codigo: string; dias: number } | null };

// Tarjeta «Tu avance» del menú: clases de su plan completadas y próximo módulo que se abre
export async function leerAvance(yo: Perfil): Promise<Avance> {
  const mods = await leerClassroom(yo);
  const normales = mods.filter((m) => !m.esBonus);
  const total = normales.reduce((n, m) => n + m.clasesPlan, 0);
  const hechas = normales.reduce((n, m) => n + m.hechas, 0);
  const hoy = new Date(new Date().toLocaleString("en-US", { timeZone: yo.zona_horaria }));
  hoy.setHours(0, 0, 0, 0);
  const siguiente = normales.filter((m) => !m.abierto && m.abre).sort((a, b) => a.abre!.localeCompare(b.abre!))[0];
  const proximo = siguiente
    ? { codigo: siguiente.codigo, dias: Math.max(1, Math.round((new Date(`${siguiente.abre}T00:00:00`).getTime() - hoy.getTime()) / 86_400_000)) }
    : null;
  return { hechas, total, proximo };
}
