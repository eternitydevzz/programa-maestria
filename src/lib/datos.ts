// Datos del programa guardados en /data (JSON). Se leen en cada visita para que
// los cambios del administrador se vean al momento. Solo para el servidor.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { clasesDe, type Fase, type GuiaComun, type GuiaVisual, type Modulo, type Sistema } from "@/lib/tipos";

const CARPETA = path.join(process.cwd(), "data");
const ARCHIVO_MODULOS = path.join(CARPETA, "modulos.json");
const ARCHIVO_SISTEMAS = path.join(CARPETA, "sistemas.json");

type DatosModulos = { modulos: Modulo[]; bonus: Modulo[] };
type DatosSistemas = { intro: string[]; sistemas: Sistema[] };

async function leerJson<T>(archivo: string): Promise<T> {
  return JSON.parse(await readFile(archivo, "utf8")) as T;
}

export const leerPrograma = (): Promise<DatosModulos> => leerJson<DatosModulos>(ARCHIVO_MODULOS);
export const leerSistemas = (): Promise<DatosSistemas> => leerJson<DatosSistemas>(ARCHIVO_SISTEMAS);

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

// Guía visual de un sistema (data/guias/<slug>.json). null si ese sistema todavía no tiene guía visual.
export async function leerGuia(slug: string): Promise<GuiaVisual | null> {
  if (!/^[a-z0-9-]+$/.test(slug)) return null; // el slug llega de la URL: nada de rutas raras
  try {
    return await leerJson<GuiaVisual>(path.join(CARPETA, "guias", `${slug}.json`));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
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
