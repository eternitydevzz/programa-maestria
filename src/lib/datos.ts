// Datos del programa guardados en /data (JSON). Se leen en cada visita para que
// los cambios del administrador se vean al momento. Solo para el servidor.
// Fase 7: los Sistemas salen de la tabla «sistemas» (con la sesión: RLS da los publicados solo a quien tiene Sistemas, y
// todos al equipo). leerSistemas() devuelve la misma forma que antes (contrato 2: api/maestro no se toca).
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { clienteServidor } from "@/lib/supabase/servidor";
import { clasesDe, type Fase, type GuiaComun, type GuiaVisual, type Modulo, type Sistema } from "@/lib/tipos";

const CARPETA = path.join(process.cwd(), "data");
const ARCHIVO_MODULOS = path.join(CARPETA, "modulos.json");

type DatosModulos = { modulos: Modulo[]; bonus: Modulo[] };
type DatosSistemas = { intro: string[]; sistemas: Sistema[] };

async function leerJson<T>(archivo: string): Promise<T> {
  return JSON.parse(await readFile(archivo, "utf8")) as T;
}

export const leerPrograma = (): Promise<DatosModulos> => leerJson<DatosModulos>(ARCHIVO_MODULOS);
// Texto de entrada de la sección (antes en data/sistemas.json; ya no se descarga un ZIP: se abre el repo)
export const INTRO_SISTEMAS = [
  "SISTEMAS MAESTRIA",
  "Sistemas listos para replicar",
  "Abre el repo de cada sistema, instálalo con Claude Code y adáptalo a tu cliente. Cada uno trae su guía paso a paso: qué necesitas, cómo instalarlo, cómo publicarlo y qué cambiar para venderlo.",
];
// Hasta la organización de GitHub (Fase C), el enlace de hoy de cada repo (ajustes.repos_url); si no está, la cuenta de siempre
const repoPorDefecto = (nombre: string) => `https://github.com/eternitydevzz/${nombre}`;

type FilaSistema = { slug: string; titulo: string; resumen: string; nivel: string; plataforma: string; tiempo_instalacion: string; stack: string[]; repo_nombre: string; portada: string | null };

export async function leerSistemas(): Promise<DatosSistemas> {
  const supabase = await clienteServidor();
  const [{ data, error }, repos] = await Promise.all([
    supabase.from("sistemas").select("slug, titulo, resumen, nivel, plataforma, tiempo_instalacion, stack, repo_nombre, portada").eq("estado", "publicada").order("orden"),
    supabase.rpc("enlaces_repos"),
  ]);
  if (error) throw new Error(`No se pudieron leer los sistemas: ${error.message}`);
  const urls = (repos.data ?? {}) as Record<string, string>;
  const sistemas: Sistema[] = ((data ?? []) as FilaSistema[]).map((f) => ({
    slug: f.slug, nombre: f.titulo, descripcion: f.resumen, nivel: f.nivel, plataforma: f.plataforma, tiempo: f.tiempo_instalacion,
    stack: f.stack, repo: urls[f.slug] ?? repoPorDefecto(f.repo_nombre), portada: f.portada ?? undefined, indice: [], html: "",
  }));
  return { intro: INTRO_SISTEMAS, sistemas };
}

// Los sistemas en borrador, solo con su nombre: el listado los enseña como «Próximamente» (sin guía ni repo)
export async function leerProximamente(): Promise<{ slug: string; titulo: string }[]> {
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("sistemas_proximamente");
  if (error) throw new Error(`No se pudieron leer los sistemas en preparación: ${error.message}`);
  return (data ?? []) as { slug: string; titulo: string }[];
}

export async function guardarPrograma(datos: DatosModulos): Promise<void> {
  await writeFile(ARCHIVO_MODULOS, JSON.stringify(datos, null, 2), "utf8");
}

export async function buscarModulo(slug: string): Promise<Modulo | undefined> {
  const { modulos } = await leerPrograma();
  return modulos.find((m) => m.slug === slug);
}

export async function buscarSistema(slug: string): Promise<Sistema | undefined> {
  const { sistemas } = await leerSistemas();
  return sistemas.find((s) => s.slug === slug);
}

// Guía visual de un sistema (sistemas.guia, con la forma GuiaVisual). null si todavía no tiene guía
export async function leerGuia(slug: string): Promise<GuiaVisual | null> {
  if (!/^[a-z0-9-]+$/.test(slug)) return null; // el slug llega de la URL: nada de rutas raras
  const supabase = await clienteServidor();
  const { data } = await supabase.from("sistemas").select("guia").eq("slug", slug).eq("estado", "publicada").maybeSingle();
  const guia = data?.guia as GuiaVisual | null | undefined;
  return guia && Array.isArray(guia.pasos) && guia.pasos.length ? guia : null;
}

// Preparación de la computadora y glosario, comunes a todas las guías
export const leerGuiaComun = (): Promise<GuiaComun> => leerJson<GuiaComun>(path.join(CARPETA, "guias", "_comun.json"));

export const totalClases = (modulos: Modulo[]): number => modulos.reduce((n, m) => n + clasesDe(m).length, 0);

// Las fases del programa salen de los propios módulos (0 a 4)
export function agruparFases(modulos: Modulo[]): Fase[] {
  const fases = [...new Set(modulos.map((m) => m.fase).filter((f): f is number => f !== null))].sort((a, b) => a - b);
  return fases.map((fase) => {
    const mods = modulos.filter((m) => m.fase === fase);
    const numeros = mods.flatMap((m) => (m.semanas.match(/\d+/g) ?? []).map(Number));
    const desde = Math.min(...numeros);
    const hasta = Math.max(...numeros);
    return {
      fase,
      modulos: mods,
      semanas: desde === hasta ? `Semana ${desde}` : `Semanas ${desde}-${hasta}`,
      clases: mods.reduce((n, m) => n + m.totalClases, 0),
    };
  });
}
