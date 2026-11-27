// Reglas de calidad de los exámenes de módulo (Jose, 27 nov: «las preguntas hay que mejorarlas mucho… que tengan
// sentido»). Recorre data/examenes/*.json. Cada examen: 10 preguntas de entender y aplicar, una sola respuesta buena,
// con su explicación y la clase de la que sale.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

type Pregunta = { p: string; o: string[]; c: number; e: string; fuente: string };
type Examen = { modulo: string; titulo: string; preguntas: Pregunta[] };

const DIR = join(process.cwd(), "data/examenes");
const archivos = (() => { try { return readdirSync(DIR).filter((f) => /^m\d{2}\.json$/.test(f)); } catch { return []; } })();
const PROHIBIDAS = [/todas las anteriores/i, /ninguna de las anteriores/i, /cu[aá]ntos m[oó]dulos/i, /cu[aá]ntas clases/i, /\busted\b/i, /\bpegá\b/i, /\bcontá\b/i, /\bdescribí\b/i];   // voseo (con tilde): «pega» en tuteo sí vale

function problemas(x: Examen): string[] {
  const p: string[] = [];
  if (!/^M\d{2}$/.test(x.modulo)) p.push("modulo con formato M01");
  if (x.preguntas.length !== 10) p.push(`tiene ${x.preguntas.length} preguntas (deben ser 10)`);
  const correctas = [0, 0, 0, 0];
  x.preguntas.forEach((q, i) => {
    const n = `pregunta ${i + 1}`;
    if (q.o.length !== 4 || new Set(q.o.map((o) => o.trim().toLowerCase())).size !== 4) p.push(`${n}: 4 respuestas distintas`);
    if (!Number.isInteger(q.c) || q.c < 0 || q.c > 3) p.push(`${n}: correcta entre 0 y 3`); else correctas[q.c]++;
    if (!q.e || q.e.length < 40 || q.e.length > 600) p.push(`${n}: explicación de 40 a 600 caracteres`);
    if (!q.fuente?.trim()) p.push(`${n}: falta la clase de la que sale (fuente)`);
    const largos = q.o.map((o) => o.length);
    if (Math.max(...largos) > 1.8 * Math.min(...largos)) p.push(`${n}: respuestas de largo muy distinto (la larga delata la buena)`);
    for (const re of PROHIBIDAS) if (re.test([q.p, ...q.o, q.e].join(" "))) p.push(`${n}: «${re.source}» no vale`);
  });
  if (correctas.some((c) => c > 4)) p.push(`una letra es la correcta más de 4 veces (${correctas.join("/")})`);
  return p;
}

describe("calidad de los exámenes (data/examenes)", () => {
  it("las reglas detectan un examen malo", () => {
    const malo: Examen = { modulo: "M00", titulo: "x", preguntas: [{ p: "¿Cuántos módulos tiene?", o: ["a", "b", "c", "una respuesta muchísimo más larga"], c: 3, e: "corta", fuente: "" }] };
    const r = problemas(malo).join(" | ");
    expect(r).toMatch(/10/);
    expect(r).toMatch(/explicación/);
    expect(r).toMatch(/fuente/);
    expect(r).toMatch(/largo/);
    expect(r).toMatch(/cu\[aá\]ntos m/);
  });
  for (const f of archivos) {
    it(`${f} cumple las reglas`, () => {
      const x = JSON.parse(readFileSync(join(DIR, f), "utf8")) as Examen;
      expect(problemas(x)).toEqual([]);
    });
  }
});
