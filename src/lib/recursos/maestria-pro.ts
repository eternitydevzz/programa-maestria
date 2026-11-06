// Maestria Pro (Cristian, 6 nov): manuales solo para alumnos de Programa, fuera de la biblioteca pública. Viven en
// data/maestria-pro/*.json con el mismo formato que las guías web (GUIAS_WEB) y scripts/importar-maestria-pro.mjs los
// sube a «recursos» con el tipo «Maestria Pro». Se pintan como las guías rápidas (/recursos/[slug]).
import type { FilaRecurso } from "./biblioteca";

type GuiaPro = { slug: string; t: string; d?: string; tema?: string; min?: number; secciones?: unknown[]; faq?: unknown; ficha?: unknown; usos?: unknown; fichaNombre?: string };

export function filasMaestriaPro(guias: GuiaPro[]): FilaRecurso[] {
  const vistos = new Set<string>();
  return guias.map((g, orden) => {
    if (!/^[a-z0-9-]{1,90}$/.test(g.slug)) throw new Error(`Maestria Pro: slug no válido «${g.slug}»`);
    if (vistos.has(g.slug)) throw new Error(`Maestria Pro: slug repetido «${g.slug}»`);
    vistos.add(g.slug);
    return {
      tipo: "Maestria Pro", slug: g.slug, titulo: g.t, tema: g.tema ?? null,
      datos: { d: g.d ?? null, min: g.min ?? null, post: null, secciones: g.secciones ?? [], faq: g.faq ?? null, ficha: g.ficha ?? null, usos: g.usos ?? null, fichaNombre: g.fichaNombre ?? null, orden },
    };
  });
}
