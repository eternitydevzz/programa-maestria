// Maestro sin IA (Cristian, 3 nov): palabras clave, «resúmeme el módulo X», cuándo lo encontrado sirve y el texto.
import { describe, expect, it } from "vitest";
import { corto, moduloDeLaPregunta, palabrasClave, textoEncontrados, textoModulo, utiles, type Encontrado } from "../maestro/contenido";

const modulos = [
  { id: "m1", slug: "claude-code", titulo: "Claude Code" },
  { id: "m2", slug: "director-ai", titulo: "Director AI" },
  { id: "m3", slug: "claude", titulo: "Claude" },
];
const enc = (titulo: string, aciertos: number, tipo: Encontrado["tipo"] = "clase", resumen: string | null = "Resumen."): Encontrado =>
  ({ tipo, titulo, enlace: tipo === "clase" ? "/classroom/x/01" : `/recursos/${titulo.toLowerCase()}`, resumen, aciertos, rango: 0.1 });

describe("palabras clave", () => {
  it("quita las vacías y las de pedir (resúmeme, módulo, puntos, números)", () => {
    expect(palabrasClave("Resúmeme el módulo de Claude Code en 5 puntos")).toEqual(["claude", "code"]);
  });
  it("sin repetir, sin signos y como mucho 8; las tildes se quedan", () => {
    expect(palabrasClave("¿Qué stack elijo para crear apps con IA? stack STACK")).toEqual(["stack", "crear", "apps", "ia"]);
    expect(palabrasClave("uno-dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince").length).toBeLessThanOrEqual(8);
    expect(palabrasClave("Cómo facturar en dólares")).toEqual(["facturar", "dólares"]);
  });
  it("una pregunta sin nada concreto no busca", () => {
    expect(palabrasClave("¿Qué me recomiendas?")).toEqual([]);
    expect(palabrasClave("¿Qué tengo que hacer esta semana?")).toEqual([]);
    expect(palabrasClave("hola, ayúdame")).toEqual([]);
  });
});

describe("«resúmeme el módulo X»", () => {
  it("encuentra el módulo por su título (el más largo que encaje)", () => {
    expect(moduloDeLaPregunta("Resúmeme el módulo de Claude Code en 5 puntos", modulos)?.id).toBe("m1");
    expect(moduloDeLaPregunta("¿de qué va el modulo director ai?", modulos)?.id).toBe("m2");
    expect(moduloDeLaPregunta("Resumen del módulo Claude", modulos)?.id).toBe("m3");
  });
  it("solo si dice «módulo» o pide un resumen", () => {
    expect(moduloDeLaPregunta("¿Cómo instalo Claude Code?", modulos)).toBeNull();
    expect(moduloDeLaPregunta("Resúmeme el módulo de ventas", modulos)).toBeNull();
  });
});

describe("cuándo sirve lo encontrado", () => {
  it("con 1 o 2 palabras, todas; con más, al menos la mitad; como mucho 3", () => {
    expect(utiles([enc("A", 1)], 2)).toEqual([]);
    expect(utiles([enc("A", 2)], 2)).toHaveLength(1);
    expect(utiles([enc("A", 2), enc("B", 1)], 4).map((e) => e.titulo)).toEqual(["A"]);
    expect(utiles([enc("A", 3), enc("B", 3), enc("C", 3), enc("D", 3)], 5)).toHaveLength(3);
    expect(utiles([enc("A", 3)], 0)).toEqual([]);
  });
  it("solo los que tocan tantas palabras como el mejor (4 nov)", () => {
    expect(utiles([enc("A", 3), enc("B", 2), enc("C", 2)], 3).map((e) => e.titulo)).toEqual(["A"]);
    expect(utiles([enc("A", 2), enc("B", 2), enc("C", 1)], 3).map((e) => e.titulo)).toEqual(["A", "B"]);
  });
});

describe("el texto de la respuesta", () => {
  it("corto: la primera frase, sin etiquetas, recortada por palabra", () => {
    expect(corto("Lo instalas <b>hoy</b>. Y luego más.")).toBe("Lo instalas hoy.");
    expect(corto(null)).toBeNull();
    expect(corto("palabra ".repeat(60))!.endsWith("…")).toBe(true);
    expect(corto("palabra ".repeat(60))!.length).toBeLessThanOrEqual(181);
  });
  it("módulo: una línea numerada por clase con enlace y, debajo, la Biblioteca", () => {
    const t = textoModulo({ titulo: "Claude Code", slug: "claude-code" }, [
      { num: "01", titulo: "Instalar Claude Code", enlace: "/classroom/claude-code/01", resumen: "Lo instalas y haces tu primer proyecto. Más." },
      { num: "02", titulo: "Skills", enlace: "/classroom/claude-code/02", resumen: null },
    ], [enc("Guía de Claude Code", 2, "recurso", "Todo en una página."), enc("Clase rara", 2, "clase")]);
    expect(t).toBe([
      "**Claude Code** · 2 clases", "",
      "1. **Instalar Claude Code** — Lo instalas y haces tu primer proyecto. [Ver clase →](/classroom/claude-code/01)",
      "2. **Skills** [Ver clase →](/classroom/claude-code/02)", "",
      "También en la Biblioteca:",
      "- **Guía de Claude Code** — Todo en una página. [Abrir →](/recursos/guía de claude code)",
    ].join("\n"));
  });
  it("módulo sin clases abiertas: lo dice y enlaza al módulo", () => {
    expect(textoModulo({ titulo: "Director AI", slug: "director-ai" }, [], [])).toBe("**Director AI** todavía no tiene clases abiertas para ti. [Ver el módulo →](/classroom/director-ai)");
  });
  it("resultados: primero el grupo del mejor resultado (4 nov); los asteriscos y corchetes del título no rompen el formato", () => {
    const t = textoEncontrados([enc("Recurso [beta]", 2, "recurso"), enc("Clase **uno**", 2)]);
    expect(t).toContain("En tus clases:\n- **Clase uno** — Resumen. [Ver clase →](/classroom/x/01)");
    expect(t).toContain("En la Biblioteca:\n- **Recurso beta** — Resumen. [Abrir →]");
    expect(t.indexOf("En la Biblioteca")).toBeLessThan(t.indexOf("En tus clases"));
    const c = textoEncontrados([enc("Clase uno", 2), enc("Recurso", 2, "recurso")]);
    expect(c.indexOf("En tus clases")).toBeLessThan(c.indexOf("En la Biblioteca"));
  });
  it("«¿Qué MCP me sirve para Google Drive?» (Cristian, 4 nov): el recurso que toca las 3 palabras va solo y primero", () => {
    const t = textoEncontrados(utiles([enc("Cinco conectores MCP", 3, "recurso"), enc("Las mejores skills, MCPs", 2), enc("Los 7 niveles", 2)], 3));
    expect(t).toContain("Cinco conectores MCP");
    expect(t).not.toContain("Los 7 niveles");
    expect(t).not.toContain("En tus clases");
  });
});
