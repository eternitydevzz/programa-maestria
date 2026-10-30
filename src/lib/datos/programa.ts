// Lecturas del programa para el alumno (plan técnico §6). Los módulos y las clases (sin contenido protegido) salen
// del catálogo con caché (datos/comun.ts), filtrado por su plan con la regla de RLS. Lo de cada alumno (drip,
// progreso, contenido protegido, notas) se lee con su sesión en cada petición: RLS decide qué ve.
import "server-only";
import { leerContenidoSeguro } from "@/lib/clase/contenido";
import type { Perfil } from "@/lib/dal";
import { catalogoDe } from "@/lib/datos/comun";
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
  const [{ modulos, clases }, aps, hechas] = await Promise.all([catalogoDe(yo), aperturas(), hechasDe(yo)]);
  const club = yo.plan === "membresia";
  return modulos.map((m) => {
    const suyas = clases.filter((c) => c.modulo_id === m.id);
    const delPlan = suyas.filter((c) => !(club && c.solo_completo));
    const ap = aps.get(m.id);
    return {
      id: m.id, slug: m.slug, codigo: m.codigo, titulo: m.titulo, fase: m.fase, portada: m.portada, orden: m.orden,
      esBonus: m.es_bonus, enlace: m.enlace,
      abierto: m.es_bonus ? true : Boolean(ap?.abierto),
      abre: m.es_bonus ? null : (ap?.abre ?? null),
      clasesPlan: delPlan.length, clasesTotal: suyas.length,
      hechas: delPlan.filter((c) => hechas.has(c.id)).length,
    };
  });
}

export async function leerModulo(yo: Perfil, slug: string): Promise<{ modulo: ModuloTarjeta; clases: ClaseLista[] } | null> {
  const [cat, aps, hechas] = await Promise.all([catalogoDe(yo), aperturas(), hechasDe(yo)]);
  const m = cat.modulos.find((x) => x.slug === slug);
  if (!m) return null;
  const club = yo.plan === "membresia";
  const ap = aps.get(m.id);
  const abierto = Boolean(ap?.abierto);
  const lista: ClaseLista[] = cat.clases.filter((c) => c.modulo_id === m.id).map((c) => ({
    id: c.id, num: c.num, titulo: c.titulo, tipo: c.tipo, soloCompleto: c.solo_completo, grupo: c.grupo,
    hecha: hechas.has(c.id),
    // Misma regla que motivo_candado() en la base de datos: plan primero, después el tiempo
    candado: club && c.solo_completo ? { motivo: "plan" } : !abierto && ap?.abre ? { motivo: "tiempo", abre: ap.abre } : null,
  }));
  const delPlan = lista.filter((c) => !(club && c.soloCompleto));
  return {
    modulo: {
      id: m.id, slug: m.slug, codigo: m.codigo, titulo: m.titulo, fase: m.fase, portada: m.portada, orden: m.orden,
      esBonus: m.es_bonus, enlace: m.enlace, abierto, abre: ap?.abre ?? null,
      clasesPlan: delPlan.length, clasesTotal: lista.length, hechas: delPlan.filter((c) => c.hecha).length,
    },
    clases: lista,
  };
}

export type SkillClase = { id: string; nombre: string; descripcion: string | null; formato: "skill_md" | "texto" | "ambos"; skill_md: string | null; texto_pegar: string | null };
export type ArchivoClase = { id: string; nombre: string; tipo: string; tamano: number };
export type RecursoRel = { slug: string; titulo: string; tipo: string; tema: string | null };

// Todo lo de una clase abierta: contenido protegido (RLS solo lo da si clase_visible), skills, archivos (sin su ruta
// interna), relacionados, pasos marcados y su nota. Lo de cada alumno no se cachea.
export async function leerClaseCompleta(yo: Perfil, claseId: string) {
  const supabase = await clienteServidor();
  const [contenido, cat, skills, archivos, rel, pasos, nota] = await Promise.all([
    supabase.from("clases_contenido").select("bunny_video_id, resumen, transcripcion, checklist, diagrama, prompts, tu_tarea, rubrica").eq("clase_id", claseId).maybeSingle(),
    catalogoDe(yo),
    supabase.from("skills").select("id, nombre, descripcion, formato, skill_md, texto_pegar").eq("clase_id", claseId).order("orden"),
    supabase.from("archivos").select("id, nombre, tipo, tamano").eq("clase_id", claseId).order("orden"),
    supabase.from("clase_recursos").select("orden, recursos(slug, titulo, tipo, tema)").eq("clase_id", claseId).order("orden"),
    supabase.from("pasos_hechos").select("indice").eq("alumno_id", yo.id).eq("clase_id", claseId),
    supabase.from("notas").select("texto").eq("alumno_id", yo.id).eq("clase_id", claseId).maybeSingle(),
  ]);
  const clase = cat.clases.find((c) => c.id === claseId);
  return {
    contenido: leerContenidoSeguro(contenido.data),
    activo: clase?.activo ?? null,
    duracion: clase?.duracion_min ?? null,
    skills: (skills.data ?? []) as SkillClase[],
    archivos: (archivos.data ?? []) as ArchivoClase[],
    relacionados: ((rel.data ?? []) as unknown as { recursos: RecursoRel | null }[]).map((r) => r.recursos).filter((r): r is RecursoRel => Boolean(r)),
    pasos: (pasos.data ?? []).map((p) => p.indice as number),
    nota: (nota.data?.texto as string | undefined) ?? "",
  };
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

export type ClaseInicio = { modulo: string; slug: string; codigo: string; num: string; titulo: string; portada: string | null };

// Inicio (§7.3): «Continuar» (la primera clase abierta sin ver), clase destacada (la elige el admin en
// ajustes.clase_destacada; si no hay, M01 · Clase 01, Cristian 30 oct), «Empieza por aquí» (la primera clase de los
// 4 primeros módulos abiertos) y «Tu ruta» (las 3 que van después de «Continuar», sin repetirla)
export async function leerInicio(yo: Perfil) {
  const supabase = await clienteServidor();
  const [mods, { clases }, hechas, { data: ajuste }] = await Promise.all([
    leerClassroom(yo),
    catalogoDe(yo),
    hechasDe(yo),
    supabase.from("ajustes").select("valor").eq("clave", "clase_destacada").maybeSingle(),
  ]);
  const club = yo.plan === "membresia";
  const abiertos = mods.filter((m) => m.abierto && !m.esBonus && m.clasesTotal > 0).sort((a, b) => a.orden - b.orden);
  const deModulo = (m: ModuloTarjeta) =>
    clases.filter((c) => c.modulo_id === m.id && !(club && c.solo_completo)).map((c) => ({ id: c.id, modulo: m.titulo, slug: m.slug, codigo: m.codigo, num: c.num, titulo: c.titulo, portada: m.portada }));
  const pendientes = abiertos.flatMap((m) => deModulo(m)).filter((c) => !hechas.has(c.id));
  const empieza = abiertos.map((m) => deModulo(m)[0]).filter(Boolean).slice(0, 4).map((c) => ({ ...c, hecha: hechas.has(c.id) }));
  const destacadaAjuste = ajuste?.valor as { slug?: string; num?: string } | undefined;
  const elegida = destacadaAjuste ?? { slug: "m01", num: "01" };
  const continuar = pendientes[0] ?? null;
  const elegidaClase = abiertos.flatMap((m) => deModulo(m)).find((c) => c.slug === elegida.slug && c.num === elegida.num) ?? empieza[0] ?? null;
  // Si la destacada es la misma que «Continuar» (alumno nuevo), se enseña otra para no repetir (Cristian, 30 oct).
  const destacada = elegidaClase && continuar && elegidaClase.id === continuar.id ? (empieza.find((c) => c.id !== continuar.id) ?? elegidaClase) : elegidaClase;
  return { continuar, destacada, empieza, ruta: pendientes.slice(1, 4), club };
}
