// Ficha de cada guía igual que la original (guia.js y logos.js de la Biblioteca; Cristian, 3 nov)
import { describe, expect, it } from "vitest";
import { convertirBiblioteca } from "../recursos/biblioteca";
import { adornar, atajosDe, huecos, iconoFicha, logosDe, partirTarjeta, siguienteDeRuta, tipoParte } from "../recursos/guia";

describe("logos de la guía (logosDe de la original)", () => {
  it("de la herramienta que más sale a la que menos, como mucho 4", () => {
    const g = { t: "YouTube con Claude Code", secciones: [{ h: "x", p: ["YouTube YouTube Claude Code github.com/a/b n8n Make Zapier"] }] };
    expect(logosDe(g).map((l) => l.n)).toEqual(["YouTube", "Claude Code", "n8n", "Make"]); // empate: el orden de la lista, como la original
  });
  it("«Claude Code» no cuenta también como «Claude»; «Google Drive» no cuenta como «Google»", () => {
    expect(logosDe({ t: "Claude Code y Google Drive" }).map((l) => l.n)).toEqual(["Claude Code", "Google Drive"]);
  });
  it("sin herramientas, sin logos", () => {
    expect(logosDe({ t: "Cómo pensar" })).toEqual([]);
  });
});

describe("partes, ficha y atajos", () => {
  it("el tipo de cada parte decide su icono y su etiqueta", () => {
    expect(tipoParte({ h: "Instálalo en un minuto", pasos: ["a"] })).toEqual(["instalar", "Instalar"]);
    expect(tipoParte({ h: "El flujo", pasos: ["a"] })).toEqual(["escalera", "Paso a paso"]);
    expect(tipoParte({ h: "x", prompts: [{ t: "a", c: "b" }] })).toEqual(["prompt", "Prompts"]);
    expect(tipoParte({ h: "x", lista: ["a"], prompts: [{ t: "a", c: "b" }] })).toEqual(["lista", "Lo clave"]);
    expect(tipoParte({ h: "Qué es", p: ["a"] })).toEqual(["libro", "Contexto"]);
  });
  it("el icono de cada fila de la ficha según su nombre", () => {
    expect(iconoFicha("Qué es")).toBe("info");
    expect(iconoFicha("Cuánto cuesta")).toBe("dinero");
    expect(iconoFicha("Repo")).toBe("enlace");
    expect(iconoFicha("Ojo")).toBe("ojo");
    expect(iconoFicha("Otra cosa")).toBe("rayo");
  });
  it("«Ir directo a»: ficha, usos, cada parte y preguntas, en ese orden", () => {
    expect(atajosDe({ ficha: [["a", "b"]], usos: [{}], secciones: [{ h: "Uno" }, { h: "Dos" }], faq: [{}] }))
      .toEqual([["ficha", "Ficha"], ["usos", "Para qué sirve"], ["parte-1", "Uno"], ["parte-2", "Dos"], ["preguntas", "Preguntas"]]);
    expect(atajosDe({ ficha: null, usos: null, secciones: [], faq: [] })).toEqual([]);
  });
  it("«/yt-script: de una idea…» se parte en título y texto con mayúscula", () => {
    expect(partirTarjeta("/yt-script: de una idea a un guion")).toEqual({ titulo: "/yt-script", texto: "De una idea a un guion" });
    expect(partirTarjeta("Sin dos puntos")).toEqual({ titulo: null, texto: "Sin dos puntos" });
  });
});

describe("el texto, sin innerHTML", () => {
  it("comandos sueltos en pastilla y github.com suelto como enlace", () => {
    expect(adornar("Usa /yt-script, luego mira github.com/a/b.")).toEqual([
      { tipo: "texto", texto: "Usa " }, { tipo: "cmd", texto: "/yt-script" }, { tipo: "texto", texto: ", luego mira " },
      { tipo: "a", texto: "github.com/a/b.", href: "https://github.com/a/b." },
    ]);
  });
  it("respeta <b> y enlaces seguros; no convierte rutas como a/b ni javascript:", () => {
    expect(adornar("<b>Hola</b> a/b")).toEqual([{ tipo: "b", texto: "Hola" }, { tipo: "texto", texto: " a/b" }]);
    expect(adornar('<a href="javascript:alert(1)">x</a>')).toEqual([{ tipo: "a", texto: "x", href: null }]);
  });
  it("los huecos de los prompts ([NICHO]) se marcan", () => {
    expect(huecos("Busca en [NICHO] hoy")).toEqual([{ hueco: false, texto: "Busca en " }, { hueco: true, texto: "[NICHO]" }, { hueco: false, texto: " hoy" }]);
  });
});

describe("siguiente paso de la ruta", () => {
  const rutas = [{ titulo: "Domina Claude", color: "verde", pasos: ["a", "b", { t: "Mapa", url: "repos.html" }] }];
  const guias = new Map([["b", { titulo: "Guía B", d: "Desc B" }]]);
  it("la siguiente guía, con su paso de cuántos", () => {
    expect(siguienteDeRuta("a", rutas, guias)).toEqual({ ruta: "Domina Claude", color: "verde", paso: 1, total: 3, fin: false, titulo: "Guía B", d: "Desc B", enlace: "/recursos/b" });
  });
  it("una página suelta de la original lleva a la Biblioteca; el último paso, a las rutas", () => {
    expect(siguienteDeRuta("b", rutas, guias)?.enlace).toBe("/biblioteca?seccion=repos");
    expect(siguienteDeRuta("x", [{ titulo: "R", color: null, pasos: ["x"] }], guias)).toMatchObject({ fin: true, enlace: "/biblioteca?seccion=rutas", color: "azul" });
    expect(siguienteDeRuta("z", rutas, guias)).toBeNull();
  });
});

it("el importador guarda la etiqueta del post («Recurso · YOUTUBE»)", () => {
  const filas = convertirBiblioteca({ CLASES: [], GUIAS: [], PROMPTS: [], HERRAMIENTAS: [], RUTAS: [], portfolio: "",
    GUIAS_WEB: [{ slug: "p", t: "P", d: "d", tema: "Vídeo", post: "YOUTUBE" }, { slug: "g", t: "G", d: "d", tema: "Vídeo" }] });
  expect(filas.map((f) => [f.tipo, f.datos.post])).toEqual([["Post", "YOUTUBE"], ["Guía rápida", null]]);
});
