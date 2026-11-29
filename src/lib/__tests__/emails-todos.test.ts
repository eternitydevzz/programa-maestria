// Auditoría (Cristian, 3 nov): todas las plantillas de email, pintadas con su ejemplo del catálogo, salen enteras
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { EMAILS } from "../correo/catalogo";
import { PLANTILLAS } from "../correo/plantillas";

const SITIO = "https://academy.codigomaestria.com";
const MAL = [/\bundefined\b/, /\bnull\b/, /\bNaN\b/, /\[object Object\]/, /\{[a-zA-Z_]+\}/, /\b[MB]\d{2}\b/, /Invalid Date/];

describe("todas las plantillas de email", () => {
  const editables = EMAILS.filter((e) => e.editable && (PLANTILLAS as Record<number, unknown>)[e.tipo]);
  it("hay plantilla para cada email editable del catálogo", () => {
    expect(editables.length).toBe(EMAILS.filter((e) => e.editable).length);
  });
  for (const e of editables) {
    it(`${e.tipo} · ${e.nombre}`, () => {
      const f = (PLANTILLAS as unknown as Record<number, (sitio: string, d: Record<string, unknown>) => { asunto: string; html: string; texto: string }>)[e.tipo];
      const m = f(SITIO, e.ejemplo);
      expect(m.asunto.trim().length).toBeGreaterThan(3);
      expect(m.texto.trim().length).toBeGreaterThan(10);
      for (const re of MAL) {
        expect(m.asunto, `asunto con ${re}`).not.toMatch(re);
        expect(m.texto, `texto con ${re}`).not.toMatch(re);
        expect(m.html.replace(/<[^>]+>/g, " "), `html con ${re}`).not.toMatch(re);
      }
      if (e.tipo !== 19) expect(m.html).toContain(SITIO);   // el 19 solo lleva el código de verificación
    });
  }
});

// Revisión final (28 nov; Jose: «info@eternity.llc»): el email 25 (contrato firmado) daba el email viejo para la copia
// en papel y las dudas, igual que el contrato. Va el contacto vigente de los textos legales.
describe("email 25 · contacto del contrato", () => {
  it("dice info@eternity.llc y nunca el email viejo", () => {
    const m = PLANTILLAS[25](SITIO, { nombre: "Ana", programa: "Grupal" });
    const todo = `${m.html}\n${m.texto}`;
    expect(todo).toContain("info@eternity.llc");
    expect(todo).not.toContain("info@codigomaestria.com");
  });
});
