// Maestria Pro (Cristian, 6 nov): manuales solo de Programa (data/maestria-pro/*.json, mismo formato que GUIAS_WEB),
// que se suben a «recursos» con su tipo propio y no salen en la biblioteca pública.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { filasMaestriaPro } from "../recursos/maestria-pro";

const guia = (slug: string, extra = {}) => ({ slug, t: `Título ${slug}`, d: "Descripción", tema: "Contenido", min: 15, secciones: [{ h: "Paso", p: ["x"] }], faq: [], ficha: [["Qué es", "y"]], usos: [], ...extra });

describe("filasMaestriaPro", () => {
  it("convierte cada manual en una fila de tipo Maestria Pro, en su orden", () => {
    const filas = filasMaestriaPro([guia("uno"), guia("dos", { fichaNombre: "Ficha" })]);
    expect(filas.map((f) => [f.tipo, f.slug, f.titulo, f.tema, f.datos.orden])).toEqual([
      ["Maestria Pro", "uno", "Título uno", "Contenido", 0], ["Maestria Pro", "dos", "Título dos", "Contenido", 1],
    ]);
    expect(filas[1].datos).toMatchObject({ d: "Descripción", min: 15, secciones: [{ h: "Paso", p: ["x"] }], fichaNombre: "Ficha", post: null });
  });

  it("rechaza un slug no válido o repetido", () => {
    expect(() => filasMaestriaPro([guia("Con Espacios")])).toThrow(/slug/);
    expect(() => filasMaestriaPro([guia("uno"), guia("uno")])).toThrow(/repetido/);
  });

  it("los manuales del repo se pueden convertir", () => {
    const dir = path.join(process.cwd(), "data", "maestria-pro");
    const guias = readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")));
    const filas = filasMaestriaPro(guias);
    expect(filas.length).toBeGreaterThanOrEqual(2);
    for (const f of filas) expect((f.datos.secciones as unknown[]).length).toBeGreaterThan(0);
  });

  it("el número del menú de la Biblioteca cuadra con los manuales del repo", () => {
    const dir = path.join(process.cwd(), "data", "maestria-pro");
    const shell = readFileSync(path.join(process.cwd(), "src", "components", "Shell.tsx"), "utf8");
    expect(Number(shell.match(/\["pro", "Maestria Pro", (\d+)\]/)?.[1])).toBe(readdirSync(dir).filter((f) => f.endsWith(".json")).length);
  });
});
