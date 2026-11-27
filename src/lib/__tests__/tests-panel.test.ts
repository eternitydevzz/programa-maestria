// Editor de tests del panel (Cristian, 3 nov): lo que acepta y lo que no
import { describe, expect, it } from "vitest";
import { esquemaTest, preguntaVacia } from "../tests/esquema";

const U = "6f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f";
const P = { p: "¿Cuál es la buena?", o: ["a", "b", "c", "d"], c: 2 };

describe("esquemaTest", () => {
  it("un test de módulo o de nivel con sus preguntas", () => {
    expect(esquemaTest.safeParse({ id: null, titulo: "Test de M01", destino: { modulo: U }, preguntas: [P], publicado: false }).success).toBe(true);
    expect(esquemaTest.safeParse({ id: U, titulo: "Test de nivel", destino: { nivel: "mago" }, preguntas: [P], publicado: true }).success).toBe(true);
  });
  it("no: sin preguntas, nivel que no existe, 3 respuestas, correcta fuera de rango o pregunta vacía", () => {
    const base = { id: null, titulo: "Test", destino: { modulo: U }, publicado: false };
    expect(esquemaTest.safeParse({ ...base, preguntas: [] }).success).toBe(false);
    expect(esquemaTest.safeParse({ ...base, destino: { nivel: "dios" }, preguntas: [P] }).success).toBe(false);
    expect(esquemaTest.safeParse({ ...base, preguntas: [{ ...P, o: ["a", "b", "c"] }] }).success).toBe(false);
    expect(esquemaTest.safeParse({ ...base, preguntas: [{ ...P, c: 4 }] }).success).toBe(false);
    expect(esquemaTest.safeParse({ ...base, preguntas: [preguntaVacia()] }).success).toBe(false);
  });
  it("cada pregunta puede llevar su explicación (se enseña si la falla; 27 nov), de 600 caracteres como mucho", () => {
    const base = { id: null, titulo: "Test", destino: { modulo: U }, publicado: false };
    const r = esquemaTest.safeParse({ ...base, preguntas: [{ ...P, e: "Porque la C es la buena." }] });
    expect(r.success && r.data.preguntas[0].e).toBe("Porque la C es la buena.");
    expect(esquemaTest.safeParse({ ...base, preguntas: [{ ...P, e: "x".repeat(601) }] }).success).toBe(false);
    expect(preguntaVacia().e).toBe("");
  });
});
