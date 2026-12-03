// Lecturas del programa para el alumno (plan técnico §6). Los módulos y las clases (sin contenido protegido) salen
// del catálogo con caché (datos/comun.ts), filtrado por su plan con la regla de RLS. Lo de cada alumno (drip,
// progreso, contenido protegido, notas) se lee con su sesión en cada petición: RLS decide qué ve.
// El equipo puede «Ver como alumno» (entrega 4): con la cookie de simulación ve el plan y la semana elegidos, sin
// tocar datos (src/lib/contenido/simular.ts); sin ella, lo ve todo como antes.
import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { leerContenidoSeguro } from "@/lib/clase/contenido";
import { elegirDestacada } from "@/lib/contenido/inicio";
import { aperturaSimulada, catalogoSimulado, COOKIE_SIMULAR, hoySimulado, leerSimulacion, type Simulacion } from "@/lib/contenido/simular";
import type { Perfil } from "@/lib/dal";
import { catalogoDe } from "@/lib/datos/comun";
import { clienteServidor } from "@/lib/supabase/servidor";

// Lo que ve esta persona: el alumno, su plan y su día; el equipo, si simula, el plan y la semana elegidos.
export type Vista = { plan: Perfil["plan"]; sim: Simulacion | null; hoy: string; hoyReal: string; equipo: boolean };

export const vistaDe = cache(async (yo: Perfil): Promise<Vista> => {
  const equipo = yo.rol === "editor" || yo.rol === "admin";
  const sim = equipo ? leerSimulacion((await cookies()).get(COOKIE_SIMULAR)?.value) : null;
  const hoyReal = new Date().toLocaleDateString("en-CA", { timeZone: yo.zona_horaria });
  return { plan: sim ? sim.plan : yo.plan, sim, hoy: sim ? hoySimulado(hoyReal, sim) : hoyReal, hoyReal, equipo };
});

async function catalogoVista(yo: Perfil, v: Vista) {
  const cat = await catalogoDe(yo);
  return v.sim ? catalogoSimulado(cat, v.sim) : cat;
}

export type Candado = null | { motivo: "plan" } | { motivo: "tiempo"; abre: string } | { motivo: "examen"; anterior: string };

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
  proximamente: boolean;        // «Próximamente» a mano: la tarjeta se ve, pero no se abre (al equipo sí)
  abre: string | null;          // fecha de apertura según su drip (null si es bonus)
  clasesPlan: number;           // clases que cuenta su plan (sin las «solo completo» en el Club)
  clasesTotal: number;
  hechas: number;
  primeraClase: string | null; // la que abre la tarjeta: la primera sin candado de plan (como el redirect de /classroom/[modulo])
  siguienteClase: { num: string; titulo: string } | null; // la primera de su plan sin ver («Continúa donde lo dejaste»)
  borrador: boolean;            // solo lo ve el equipo («Ver borradores»)
  desbloqueo: Desbloqueo | null; // engranaje del equipo; null para el alumno
  bloqueadoPor: string | null;  // le toca por semana pero falta aprobar el examen de este módulo (título; 27 nov)
};
export type Desbloqueo = { club: number; completo: number; fecha: string | null; oculto: boolean };

export type ClaseLista = { id: string; num: string; titulo: string; tipo: string; soloCompleto: boolean; grupo: string; hecha: boolean; candado: Candado; borrador: boolean; duracion: number | null };


type Apertura = { modulo_id: string; abierto: boolean; abre: string | null };
type Drip = { id: string; es_bonus: boolean; proximamente: boolean; drip_membresia_semana: number; drip_completo_semana: number; desbloqueo_fecha: string | null; oculto: boolean };

// El drip de cada módulo, solo para el equipo (engranaje y simulación): RLS le deja leer todos
async function dripEquipo(v: Vista): Promise<Map<string, Drip>> {
  if (!v.equipo) return new Map();
  const supabase = await clienteServidor();
  const { data } = await supabase.from("modulos").select("id, es_bonus, proximamente, drip_membresia_semana, drip_completo_semana, desbloqueo_fecha, oculto");
  return new Map(((data ?? []) as Drip[]).map((d) => [d.id, d]));
}

// El equipo (admin, editor y revisor: los únicos sin plan) sin «Ver como alumno» lo ve todo abierto, como un alumno del
// completo (Cristian, 2 nov): sin plan ni fecha de alta, apertura_modulos() le daba casi todo cerrado. Con «Ver como
// alumno» ve el drip simulado.
const todoAbierto = (v: Vista) => !v.sim && v.plan === null;

// Abierto o no, y cuándo abre: el de la base de datos (apertura_modulos) o, si el equipo simula, el simulado
async function aperturas(v: Vista, drip: Map<string, Drip>): Promise<Map<string, Apertura>> {
  if (todoAbierto(v)) return new Map();
  if (v.sim) {
    const s = v.sim;
    return new Map([...drip.values()].map((d) => [d.id, { modulo_id: d.id, ...aperturaSimulada(d, s, v.hoyReal) }]));
  }
  const supabase = await clienteServidor();
  const { data } = await supabase.rpc("apertura_modulos");
  return new Map(((data ?? []) as Apertura[]).map((a) => [a.modulo_id, a]));
}

// Módulos que le tocan por semana pero siguen cerrados por el examen del anterior (27 nov). Solo con su vista real:
// el equipo (todo abierto) y la simulación no los tienen
async function bloqueosPorExamen(v: Vista): Promise<Map<string, string>> {
  if (todoAbierto(v) || v.sim) return new Map();
  const { data } = await (await clienteServidor()).rpc("mis_modulos_bloqueados");
  return new Map(((data ?? []) as { modulo_id: string; anterior_titulo: string }[]).map((b) => [b.modulo_id, b.anterior_titulo]));
}

const desbloqueoDe = (d: Drip | undefined): Desbloqueo | null =>
  d ? { club: d.drip_membresia_semana, completo: d.drip_completo_semana, fecha: d.desbloqueo_fecha, oculto: d.oculto } : null;

async function hechasDe(yo: Perfil): Promise<Set<string>> {
  const supabase = await clienteServidor();
  const { data } = await supabase.from("progreso").select("clase_id").eq("alumno_id", yo.id);
  return new Set((data ?? []).map((p) => p.clase_id as string));
}

// Una vez por petición (cache de React): la piden «Tu avance» y los Avisos del layout y la página; sin cache eran 3
// apertura_modulos() y 3 mis_modulos_bloqueados() por carga (medido 3 dic, «toda la app va lenta»)
export const leerClassroom = cache(async (yo: Perfil): Promise<ModuloTarjeta[]> => {
  const v = await vistaDe(yo);
  const drip = await dripEquipo(v);
  const [{ modulos, clases }, aps, hechas, bloqueos] = await Promise.all([catalogoVista(yo, v), aperturas(v, drip), hechasDe(yo), bloqueosPorExamen(v)]);
  const club = v.plan === "membresia";
  return modulos.map((m) => {
    const suyas = clases.filter((c) => c.modulo_id === m.id);
    const delPlan = suyas.filter((c) => !(club && c.solo_completo));
    const ap = aps.get(m.id);
    return {
      id: m.id, slug: m.slug, codigo: m.codigo, titulo: m.titulo, fase: m.fase, portada: m.portada, orden: m.orden,
      esBonus: m.es_bonus, enlace: m.enlace, proximamente: Boolean(m.proximamente),
      abierto: todoAbierto(v) ? true : m.proximamente ? false : m.es_bonus ? true : Boolean(ap?.abierto),
      abre: m.es_bonus || todoAbierto(v) ? null : (ap?.abre ?? null),
      clasesPlan: delPlan.length, clasesTotal: suyas.length,
      hechas: delPlan.filter((c) => hechas.has(c.id)).length,
      // La tarjeta enlaza directo a la clase: sin pasar por /classroom/[modulo], que solo redirige (un viaje menos, 1 nov)
      primeraClase: (delPlan[0] ?? suyas[0])?.num ?? null,
      siguienteClase: ((c) => (c ? { num: c.num, titulo: c.titulo } : null))(delPlan.find((c) => !hechas.has(c.id))),
      borrador: m.estado === "borrador",
      desbloqueo: desbloqueoDe(drip.get(m.id)),
      bloqueadoPor: bloqueos.get(m.id) ?? null,
    };
  });
});

// El id de una clase por su módulo y número, del catálogo en caché: deja pedir su contenido a la vez que el módulo
// (la página de la clase hacía 3 tandas de consultas seguidas; 1 nov, velocidad)
export async function idDeClase(yo: Perfil, slug: string, num: string): Promise<string | null> {
  const cat = await catalogoVista(yo, await vistaDe(yo));
  const m = cat.modulos.find((x) => x.slug === slug);
  return (m && cat.clases.find((c) => c.modulo_id === m.id && c.num === num)?.id) ?? null;
}

export async function leerModulo(yo: Perfil, slug: string): Promise<{ modulo: ModuloTarjeta; clases: ClaseLista[] } | null> {
  const v = await vistaDe(yo);
  const drip = await dripEquipo(v);
  const [cat, aps, hechas, bloqueos] = await Promise.all([catalogoVista(yo, v), aperturas(v, drip), hechasDe(yo), bloqueosPorExamen(v)]);
  const m = cat.modulos.find((x) => x.slug === slug);
  // «Próximamente»: el alumno no entra ni por la URL (RLS tampoco le da sus clases); el equipo sí, para prepararlo
  if (!m || (m.proximamente && !todoAbierto(v))) return null;
  const club = v.plan === "membresia";
  const ap = aps.get(m.id);
  const abierto = todoAbierto(v) || Boolean(ap?.abierto);
  const anterior = bloqueos.get(m.id) ?? null;
  const lista: ClaseLista[] = cat.clases.filter((c) => c.modulo_id === m.id).map((c) => ({
    id: c.id, num: c.num, titulo: c.titulo, tipo: c.tipo, soloCompleto: c.solo_completo, grupo: c.grupo,
    hecha: hechas.has(c.id),
    // Misma regla que motivo_candado() en la base de datos: plan primero, después el examen del anterior (27 nov) y el tiempo
    candado: club && c.solo_completo ? { motivo: "plan" } : !abierto && anterior ? { motivo: "examen", anterior }
      : !abierto && ap?.abre ? { motivo: "tiempo", abre: ap.abre } : null,
    borrador: c.estado === "borrador",
    duracion: c.duracion_min ?? null,
  }));
  const delPlan = lista.filter((c) => !(club && c.soloCompleto));
  return {
    modulo: {
      id: m.id, slug: m.slug, codigo: m.codigo, titulo: m.titulo, fase: m.fase, portada: m.portada, orden: m.orden,
      esBonus: m.es_bonus, enlace: m.enlace, proximamente: Boolean(m.proximamente), abierto, abre: ap?.abre ?? null,
      clasesPlan: delPlan.length, clasesTotal: lista.length, hechas: delPlan.filter((c) => c.hecha).length,
      primeraClase: (lista.find((c) => !c.candado) ?? lista[0])?.num ?? null,
      siguienteClase: ((c) => (c ? { num: c.num, titulo: c.titulo } : null))(delPlan.find((c) => !c.hecha)),
      borrador: m.estado === "borrador", desbloqueo: desbloqueoDe(drip.get(m.id)), bloqueadoPor: anterior,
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
    catalogoDe(yo), // solo para activo y duración (sin filtrar: es la clase que ya se abrió)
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

export type Avance = { hechas: number; total: number; proximo: { codigo: string; titulo: string; dias: number } | null };

// Tarjeta «Tu avance» del menú: clases de su plan completadas y próximo módulo que se abre
export async function leerAvance(yo: Perfil): Promise<Avance> {
  const [mods, v] = await Promise.all([leerClassroom(yo), vistaDe(yo)]);
  const normales = mods.filter((m) => !m.esBonus);
  const total = normales.reduce((n, m) => n + m.clasesPlan, 0);
  const hechas = normales.reduce((n, m) => n + m.hechas, 0);
  const hoy = new Date(`${v.hoy}T00:00:00`);   // el día del alumno (o el simulado)
  const siguiente = normales.filter((m) => !m.abierto && !m.proximamente && m.abre).sort((a, b) => a.abre!.localeCompare(b.abre!))[0];
  const proximo = siguiente
    ? { codigo: siguiente.codigo, titulo: siguiente.titulo, dias: Math.max(1, Math.round((new Date(`${siguiente.abre}T00:00:00`).getTime() - hoy.getTime()) / 86_400_000)) }
    : null;
  return { hechas, total, proximo };
}

export type ClaseInicio = { modulo: string; slug: string; codigo: string; num: string; titulo: string; portada: string | null };

// Inicio (§7.3): «Continuar» (la primera clase abierta sin ver), clase destacada (la elige el admin con «Destacar en
// Inicio»; el alumno la lee con clase_destacada(), entrega 4; si no le toca o no hay, M01 · Clase 01, Cristian 30 oct),
// «Empieza por aquí» (la primera clase de los 4 primeros módulos abiertos) y «Tu ruta» (las 3 que van después de
// «Continuar», sin repetirla)
export async function leerInicio(yo: Perfil) {
  const supabase = await clienteServidor();
  const v = await vistaDe(yo);
  const [mods, { clases }, hechas, { data: destacadaId }] = await Promise.all([
    leerClassroom(yo),
    catalogoVista(yo, v),
    hechasDe(yo),
    supabase.rpc("clase_destacada"),
  ]);
  const club = v.plan === "membresia";
  const abiertos = mods.filter((m) => m.abierto && !m.esBonus && m.clasesTotal > 0).sort((a, b) => a.orden - b.orden);
  const deModulo = (m: ModuloTarjeta) =>
    clases.filter((c) => c.modulo_id === m.id && !(club && c.solo_completo)).map((c) => ({ id: c.id, modulo: m.titulo, slug: m.slug, codigo: m.codigo, num: c.num, titulo: c.titulo, portada: m.portada }));
  const pendientes = abiertos.flatMap((m) => deModulo(m)).filter((c) => !hechas.has(c.id));
  const empieza = abiertos.map((m) => deModulo(m)[0]).filter(Boolean).slice(0, 4).map((c) => ({ ...c, hecha: hechas.has(c.id) }));
  const continuar = pendientes[0] ?? null;
  const disponibles = abiertos.flatMap((m) => deModulo(m));
  const destacada = elegirDestacada({
    elegidaId: (destacadaId as string | null) ?? null,
    porDefectoId: disponibles.find((c) => c.slug === "m01" && c.num === "01")?.id ?? null,
    continuarId: continuar?.id ?? null,
    disponibles,
    empieza,
  });
  // El programa entero para la constelación de Inicio (Cristian, 2 nov): cada módulo con si está abierto, en curso o cuándo abre
  const mapa = mods.filter((m) => !m.esBonus).sort((a, b) => a.orden - b.orden)
    .map((m) => ({ codigo: m.codigo, titulo: m.titulo, abierto: m.abierto, abre: m.abre, enCurso: m.slug === continuar?.slug }));
  return { continuar, destacada, empieza, ruta: pendientes.slice(1, 4), club, mapa, hoy: v.hoy, vistas: hechas.size };
}
