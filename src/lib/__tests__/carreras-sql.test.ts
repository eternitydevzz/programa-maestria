// scripts/carreras-a-sql.mjs (mejora 17): solo genera la temporada si tiene justo 150 + 210 preguntas bien hechas.
import { describe, expect, it } from "vitest";
import { problemas, sqlTemporada, TOTAL } from "../../../scripts/carreras-a-sql.mjs";

const pregunta = (modo: string, nivel: number, rotacion: number, i: number) =>
  ({ modo, nivel, rotacion, p: `Pregunta ${modo} ${nivel}.${rotacion}.${i} con comilla 'simple'`, o: ["a", "b", "c", "d"], c: i % 4, fuente: "M02-04" });
const completa = () => ({ temporada: 1, empieza: "2026-12-02", preguntas: Object.entries(TOTAL as Record<string, number[]>).flatMap(([modo, t]) =>
  [1, 2, 3].flatMap((nivel) => [1, 2, 3].flatMap((r) => Array.from({ length: t[nivel - 1] }, (_, i) => pregunta(modo, nivel, r, i))))) });

describe("carreras-a-sql", () => {
  it("una temporada completa tiene 360 preguntas (150 fáciles y 210 complejas) y vale", () => {
    const x = completa();
    expect(x.preguntas).toHaveLength(360);
    expect(x.preguntas.filter((q) => q.modo === "superviviente")).toHaveLength(150);
    expect(problemas(x)).toEqual([]);
  });
  it("el SQL crea la temporada de 60 días y escapa las comillas", () => {
    const sql = sqlTemporada(completa());
    expect(sql).toContain("values (1, '2026-12-02', '2027-01-30')");
    expect(sql).toContain("con comilla ''simple''");
    expect(sql.match(/\(1, 'superviviente', 1, 1, \d+,/g)).toHaveLength(5);
  });
  it("si falta una pregunta o una tiene opciones repetidas, no genera nada", () => {
    const x = completa(); x.preguntas.pop();
    expect(problemas(x)).toEqual(["hardcore-3-3: tiene 39 preguntas (deben ser 40)"]);
    expect(() => sqlTemporada(x)).toThrow(/no vale/);
    const y = completa(); y.preguntas[0].o = ["a", "a", "c", "d"];
    expect(problemas(y)[0]).toMatch(/4 opciones distintas/);
  });
});

describe("carreras-a-sql --extra (2 dic)", () => {
  it("la tanda extra de la temporada 1 vale y va detrás de las que ya hay", async () => {
    const { readFileSync } = await import("node:fs");
    const { sqlExtra } = await import("../../../scripts/carreras-a-sql.mjs");
    const x = JSON.parse(readFileSync("data/carreras/temporada-1-extra.json", "utf8"));
    expect(x.preguntas).toHaveLength(360);
    const sql = sqlExtra(x);
    expect(sql).toContain("(1, 'superviviente', 1, 1, 6, ");   // la 1.ª extra de una ronda de 5 va con orden 6
    expect(sql).toContain("(1, 'hardcore', 3, 3, 80, ");       // la última de una ronda de 40 va con orden 80
    expect(sql).not.toContain("carreras_temporadas");          // no vuelve a crear la temporada
  });
});
