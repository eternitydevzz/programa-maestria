// Pruebas de la Fase 6 · A3b sin base de datos: de los datos de la Biblioteca (web/*.js y repos.html) a filas de
// «recursos», y el pintado seguro de su HTML (solo <b> y <a>; lo demás, texto).
import { describe, expect, it } from "vitest";
import { convertirBiblioteca, enlaceSeguro, leerPortfolio, slugDe, trozosHtml, type FuenteBiblioteca } from "../recursos/biblioteca";

const fuente: FuenteBiblioteca = {
  CLASES: [{ t: "5 sistemas IA", id: "dHyIWdqZgqw", url: "https://codigomaestria.com/ver-page?v=dHyIWdqZgqw", img: "https://i.ytimg.com/vi/dHyIWdqZgqw/hqdefault.jpg" }],
  GUIAS: [{ slug: "primer-cliente", t: "Tu primer cliente", d: "El método", cat: "Conseguir clientes", pags: 7, img: "original/assets/portadas/primer-cliente.webp", pdf: "recursos-pdf/primer-cliente.pdf" }],
  GUIAS_WEB: [
    { slug: "que-es-un-asistente-de-ia", t: "¿Qué es un asistente?", d: "Sin tecnicismos", tema: "Empezar", min: 6, secciones: [{ h: "Qué es", p: ["Un <b>programa</b>."] }] },
    { slug: "claude-lleva-tu-youtube", t: "Claude lleva tu YouTube", d: "11 skills", tema: "Contenido", min: 8, post: true, secciones: [] },
  ],
  PROMPTS: [
    { t: "Encuentra el dinero", d: "Cuatro prompts", para: "Auditoría", tema: "Negocio", prompts: [{ t: "1 · La foto", c: "Actúa como consultor." }] },
    { t: "Encuentra el dinero", d: "Repetido a propósito", para: "x", tema: "Negocio", prompts: [{ t: "1", c: "c" }] },
  ],
  HERRAMIENTAS: [
    { tipo: "Skill", cat: "Skills", repo: "anthropics/skills", estrellas: "184k", licencia: "MIT", t: "Las skills oficiales", d: "Word y Excel", para: "Informes", cmds: [{ donde: "Claude Code", c: "/plugin add" }] },
    { tipo: "MCP", cat: "MCP", repo: "microsoft/playwright-mcp", t: "Playwright MCP", d: "Navegador", para: "Pruebas", cmds: [] },
    { tipo: "Herramienta", cat: "Herramientas", url: "https://github.com/ggml-org/whisper.cpp", t: "whisper.cpp", d: "Transcribe", para: "Clases", cmds: [] },
  ],
  RUTAS: [{ id: "fundamentos", color: "azul", t: "Empieza con IA", d: "Desde cero", pasos: ["que-es-un-asistente-de-ia"] }],
  portfolio: "Stirling-Tools/Stirling-PDF|Oficina / PDF|93|10|2|1000|3000|50|200 n8n-io/n8n|Automatización|206|10|5|2000|10000|300|1500",
};

describe("de la Biblioteca a «recursos»", () => {
  const filas = convertirBiblioteca(fuente);
  const de = (tipo: string) => filas.filter((f) => f.tipo === tipo);

  it("una fila por recurso, en las 10 secciones (las guías rápidas y los posts se separan por «post»)", () => {
    expect(Object.fromEntries(["Ruta", "Clase", "Guía", "Guía rápida", "Post", "Prompts", "Skill", "MCP", "Herramienta", "Repo"].map((t) => [t, de(t).length])))
      .toEqual({ Ruta: 1, Clase: 1, Guía: 1, "Guía rápida": 1, Post: 1, Prompts: 2, Skill: 1, MCP: 1, Herramienta: 1, Repo: 2 });
  });
  it("cada recurso guarda su sitio dentro de su sección (las rutas van de fácil a difícil)", () => {
    expect(de("Prompts").map((f) => f.datos.orden)).toEqual([0, 1]);
    expect(de("Ruta")[0].datos.orden).toBe(0);
  });
  it("todos los slugs son distintos (dos packs con el mismo título no chocan)", () => {
    expect(new Set(filas.map((f) => f.slug)).size).toBe(filas.length);
    expect(de("Prompts").map((f) => f.slug)).toEqual(["encuentra-el-dinero", "encuentra-el-dinero-2"]);
  });
  it("la guía PDF guarda la ruta del PDF y de la portada para subirlas a Storage", () => {
    expect(de("Guía")[0]).toMatchObject({ slug: "primer-cliente", titulo: "Tu primer cliente", tema: "Conseguir clientes", datos: { d: "El método", pags: 7, pdf: "biblioteca/primer-cliente.pdf", portada: "biblioteca/primer-cliente.webp" } });
  });
  it("las guías rápidas guardan sus secciones; las rutas, sus pasos; los prompts, cada prompt", () => {
    expect(de("Guía rápida")[0].datos.secciones).toEqual([{ h: "Qué es", p: ["Un <b>programa</b>."] }]);
    expect(de("Ruta")[0].datos.pasos).toEqual(["que-es-un-asistente-de-ia"]);
    expect(de("Prompts")[0].datos.prompts).toEqual([{ t: "1 · La foto", c: "Actúa como consultor." }]);
  });
  it("la clase en vídeo y la herramienta guardan su enlace", () => {
    expect(de("Clase")[0].datos).toMatchObject({ youtube: "dHyIWdqZgqw", url: "https://codigomaestria.com/ver-page?v=dHyIWdqZgqw" });
    expect(de("Herramienta")[0].datos.url).toBe("https://github.com/ggml-org/whisper.cpp");
    expect(de("Skill")[0].datos.url).toBe("https://github.com/anthropics/skills");
  });
});

describe("mapa de repos (la cadena «portfolio» de repos.html)", () => {
  it("lee cada repo con sus cifras", () => {
    expect(leerPortfolio(fuente.portfolio)[1]).toEqual({ repo: "n8n-io/n8n", cat: "Automatización", estrellas: 206, instalacion: 10, venta: 5, setup: [2000, 10000], mensual: [300, 1500] });
  });
  it("las estrellas pueden llevar decimales (miles: 1.7 = 1.700)", () => {
    expect(leerPortfolio("relaticle/relaticle|CRM + agentes IA|1.7|7|5|3000|12000|200|800")[0].estrellas).toBe(1.7);
  });
  it("una línea rota se salta", () => {
    expect(leerPortfolio("bien/repo|Cat|1|2|3|4|5|6|7 roto|x")).toHaveLength(1);
  });
});

describe("slugs", () => {
  it("minúsculas, sin tildes ni signos, con guiones", () => {
    expect(slugDe("¿Qué es la IA? Guía 2.0")).toBe("que-es-la-ia-guia-2-0");
    expect(slugDe("¡¡¡")).toBe("recurso");
  });
});

describe("HTML de la Biblioteca pintado sin innerHTML", () => {
  it("solo <b> y <a>; todo lo demás queda como texto", () => {
    expect(trozosHtml('Hola <b>tú</b> y <a href="https://x.com" target="_blank">esto</a> con <documento> y <script>x</script>')).toEqual([
      { tipo: "texto", texto: "Hola " }, { tipo: "b", texto: "tú" }, { tipo: "texto", texto: " y " },
      { tipo: "a", texto: "esto", href: "https://x.com" }, { tipo: "texto", texto: " con <documento> y <script>x</script>" },
    ]);
  });
  it("los enlaces: https tal cual, las guías de la Biblioteca a /recursos, el resto sin enlace", () => {
    expect(enlaceSeguro("https://github.com/a/b")).toBe("https://github.com/a/b");
    expect(enlaceSeguro("guias/que-es-un-asistente-de-ia.html")).toBe("/recursos/que-es-un-asistente-de-ia");
    expect(enlaceSeguro("javascript:alert(1)")).toBeNull();
    expect(enlaceSeguro("http://inseguro.com")).toBeNull();
  });
});
