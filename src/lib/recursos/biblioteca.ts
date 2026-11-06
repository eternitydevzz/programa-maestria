// Biblioteca dentro de Programa (Fase 6 · A3b, plan §7.20): de los datos de la Biblioteca (web/*.js y la cadena
// «portfolio» de repos.html) a filas de la tabla «recursos», y el pintado seguro de su HTML. Sin dependencias ni
// alias: lo usan scripts/importar-biblioteca.mjs (Node con tipos) y las páginas, y se prueba con Vitest.

export type TipoRecurso = "Ruta" | "Clase" | "Guía" | "Guía rápida" | "Post" | "Prompts" | "Skill" | "MCP" | "Herramienta" | "Repo" | "Maestria Pro";
export type FilaRecurso = { tipo: TipoRecurso; slug: string; titulo: string; tema: string | null; datos: Record<string, unknown> };

type Texto = string | undefined;
export type FuenteBiblioteca = {
  CLASES: { t: string; id: string; url: string; img: string }[];
  GUIAS: { slug: string; t: string; d: Texto; cat: Texto; pags?: number; img: Texto; pdf: Texto }[];
  GUIAS_WEB: { slug: string; t: string; d: Texto; tema: Texto; min?: number; post?: string | boolean; secciones?: unknown[]; faq?: unknown; ficha?: unknown; usos?: unknown; fichaNombre?: Texto }[];
  PROMPTS: { t: string; d: Texto; para: Texto; tema: Texto; prompts: { t: string; c: string }[] }[];
  HERRAMIENTAS: { tipo?: Texto; cat: Texto; repo?: Texto; url?: Texto; estrellas?: Texto; licencia?: Texto; t: string; d: Texto; para: Texto; cmds?: unknown[] }[];
  RUTAS: { id: string; color: Texto; t: string; d: Texto; pasos: string[] }[];
  portfolio: string;
};

export function slugDe(texto: string): string {
  const s = texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/, "");
  return s || "recurso";
}

export type Repo = { repo: string; cat: string; estrellas: number; instalacion: number; venta: number; setup: [number, number]; mensual: [number, number] };

// «repo|categoría|estrellas (miles, puede llevar decimales: 1.7)|instalación|venta|setup mín|setup máx|mensual mín|mensual máx», separados por espacios
// (una línea que no encaja entera, se salta)
export function leerPortfolio(texto: string): Repo[] {
  const re = /([^\s|]+\/[^\s|]+)\|([^|]+)\|(\d+(?:\.\d+)?)\|(\d+)\|(\d+)\|(\d+)\|(\d+)\|(\d+)\|(\d+)(?=\s|$)/g;
  return [...texto.matchAll(re)].map(([, repo, cat, ...n]) => {
    const [estrellas, instalacion, venta, a, b, m, x] = n.map(Number);
    return { repo, cat: cat.trim(), estrellas, instalacion, venta, setup: [a, b], mensual: [m, x] };
  });
}

const TIPO_HERRAMIENTA: Record<string, TipoRecurso> = { Skills: "Skill", MCP: "MCP", Herramientas: "Herramienta" };
const nulo = (t: Texto) => (t && t.trim() ? t.trim() : null);

export function convertirBiblioteca(f: FuenteBiblioteca): FilaRecurso[] {
  const usados = new Set<string>();
  // Un slug repetido (dos packs con el mismo título) recibe -2, -3…
  const unico = (base: string) => {
    let s = base;
    for (let i = 2; usados.has(s); i++) s = `${base}-${i}`;
    usados.add(s);
    return s;
  };
  const filas: FilaRecurso[] = [];
  // «orden»: el sitio que tiene en su sección de la Biblioteca (las rutas van de fácil a difícil, no por título)
  const enSeccion: Partial<Record<TipoRecurso, number>> = {};
  const poner = (tipo: TipoRecurso, base: string, titulo: string, tema: Texto, datos: Record<string, unknown>) => {
    const orden = enSeccion[tipo] ?? 0;
    enSeccion[tipo] = orden + 1;
    filas.push({ tipo, slug: unico(slugDe(base)), titulo: titulo.trim(), tema: nulo(tema), datos: { ...datos, orden } });
  };

  for (const r of f.RUTAS) poner("Ruta", `ruta-${r.id}`, r.t, null as unknown as Texto, { d: nulo(r.d), color: r.color ?? "azul", pasos: r.pasos });
  for (const c of f.CLASES) poner("Clase", `clase-${c.id}`, c.t, undefined, { youtube: c.id, url: c.url, img: c.img });
  for (const g of f.GUIAS) {
    const archivo = (ruta: Texto) => (ruta ? `biblioteca/${ruta.split("/").pop()}` : null);
    poner("Guía", g.slug, g.t, g.cat, { d: nulo(g.d), pags: g.pags ?? null, pdf: archivo(g.pdf), portada: archivo(g.img) });
  }
  for (const g of f.GUIAS_WEB)
    poner(g.post ? "Post" : "Guía rápida", g.slug, g.t, g.tema, {
      d: nulo(g.d), min: g.min ?? null, post: typeof g.post === "string" ? nulo(g.post) : null, secciones: g.secciones ?? [], faq: g.faq ?? null, ficha: g.ficha ?? null, usos: g.usos ?? null, fichaNombre: g.fichaNombre ?? null,
    });
  for (const p of f.PROMPTS) poner("Prompts", p.t, p.t, p.tema, { d: nulo(p.d), para: nulo(p.para), prompts: p.prompts });
  for (const h of f.HERRAMIENTAS) {
    const tipo = TIPO_HERRAMIENTA[h.cat ?? ""] ?? "Herramienta";
    poner(tipo, h.t, h.t, h.cat, {
      d: nulo(h.d), para: nulo(h.para), repo: h.repo ?? null, url: h.url ?? (h.repo ? `https://github.com/${h.repo}` : null),
      estrellas: h.estrellas ?? null, licencia: h.licencia ?? null, cmds: h.cmds ?? [],
    });
  }
  for (const r of leerPortfolio(f.portfolio))
    poner("Repo", `repo-${r.repo.replace("/", "-")}`, r.repo, r.cat, { url: `https://github.com/${r.repo}`, estrellas: r.estrellas, instalacion: r.instalacion, venta: r.venta, setup: r.setup, mensual: r.mensual });
  return filas;
}

// ---------------------------------------------------------------------------------------------------------
// El texto de la Biblioteca trae <b> y <a href> (contado el 31 oct: 114 y 176; nada más). Se pinta sin innerHTML:
// esas dos etiquetas se convierten en trozos y todo lo demás (también «<documento>» de un prompt) se queda como texto.
export type Trozo = { tipo: "texto" | "b"; texto: string } | { tipo: "a"; texto: string; href: string | null };

// https tal cual; «guia.html» o «guias/guia.html» → /recursos/guia; cualquier otra cosa (javascript:, http:) sin enlace
export function enlaceSeguro(href: string): string | null {
  if (/^https:\/\/[^\s"'<>]+$/i.test(href)) return href;
  const interna = href.match(/^(?:\.\/)?(?:guias\/)?([a-z0-9-]+)\.html(?:#[a-z0-9-]*)?$/i);
  return interna ? `/recursos/${interna[1].toLowerCase()}` : null;
}

const quitarEtiquetas = (t: string) => t.replace(/<\/?b>/g, "");

export function trozosHtml(html: string): Trozo[] {
  const trozos: Trozo[] = [];
  const re = /<b>([\s\S]*?)<\/b>|<a\s+[^>]*?href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g;
  let ultimo = 0;
  for (const m of html.matchAll(re)) {
    if (m.index! > ultimo) trozos.push({ tipo: "texto", texto: html.slice(ultimo, m.index) });
    if (m[1] !== undefined) trozos.push({ tipo: "b", texto: quitarEtiquetas(m[1]) });
    else trozos.push({ tipo: "a", texto: quitarEtiquetas(m[3]), href: enlaceSeguro(m[2]) });
    ultimo = m.index! + m[0].length;
  }
  if (ultimo < html.length) trozos.push({ tipo: "texto", texto: html.slice(ultimo) });
  return trozos;
}
