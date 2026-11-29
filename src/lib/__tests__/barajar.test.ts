// Orden distinto de preguntas y respuestas en cada intento (27 nov): como se enseña la correcta al fallar, así no se
// aprueba repitiendo de memoria «la B, la A…». El servidor corrige en el orden original: hay que deshacer el barajado.
import { describe, expect, it } from "vitest";
import { barajarTest, respuestasOriginales } from "@/lib/tests/barajar";

const test10 = { id: "t", titulo: "T", preguntas: Array.from({ length: 10 }, (_, i) => ({ p: `P${i}`, o: [`${i}a`, `${i}b`, `${i}c`, `${i}d`] })) };

describe("barajarTest", () => {
  it("con la misma semilla, el mismo orden", () => {
    expect(barajarTest(test10, 42)).toEqual(barajarTest(test10, 42));
  });
  it("dos semillas distintas dan otro orden", () => {
    const a = barajarTest(test10, 1).preguntas.map((p) => p.orig).join();
    const b = barajarTest(test10, 2).preguntas.map((p) => p.orig).join();
    expect(a).not.toBe(b);
  });
  it("no pierde ni repite preguntas ni respuestas", () => {
    const b = barajarTest(test10, 7);
    expect(b.preguntas.map((p) => p.orig).sort((x, y) => x - y)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    for (const p of b.preguntas) expect([...p.o].sort()).toEqual([...test10.preguntas[p.orig].o].sort());
  });
  it("respuestasOriginales devuelve, por pregunta original, el índice original de lo elegido (50 semillas)", () => {
    for (let s = 1; s <= 50; s++) {
      const b = barajarTest(test10, s);
      // El alumno elige en pantalla la opción cuyo texto termina en «c» (índice original 2) en todas
      const elegidas = b.preguntas.map((p) => p.o.findIndex((x) => x.endsWith("c")));
      expect(respuestasOriginales(b, elegidas)).toEqual(Array(10).fill(2));
    }
  });
});
