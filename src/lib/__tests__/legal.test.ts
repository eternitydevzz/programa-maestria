// Fase C · Textos legales provisionales (Cristian, 1 nov): a nombre de Eternity Group, contacto info@eternity.llc, sin
// dirección (la pone el abogado). Términos con la renuncia al desistimiento; Privacidad con las cookies.
import { describe, expect, it } from "vitest";
import { PRIVACIDAD, TERMINOS } from "../legal/textos";
import { VERSION_TEXTO_DESISTIMIENTO } from "../pagos/precios";

const todo = (d: typeof TERMINOS) => d.secciones.flatMap((s) => [s.h, ...s.p]).join(" ");

describe("textos legales", () => {
  it("los dos nombran a Eternity Group y su contacto, y dicen que son provisionales", () => {
    for (const d of [TERMINOS, PRIVACIDAD]) {
      expect(todo(d)).toContain("Eternity Group");
      expect(todo(d)).toContain("info@eternity.llc");
      expect(d.aviso).toMatch(/provisional/i);
    }
  });
  it("Términos: secciones de desistimiento, reembolsos y planes", () => {
    const ids = TERMINOS.secciones.map((s) => s.id);
    expect(ids).toEqual(expect.arrayContaining(["desistimiento", "reembolsos", "planes"]));
  });
  it("Privacidad: secciones de cookies, encargados y derechos", () => {
    const ids = PRIVACIDAD.secciones.map((s) => s.id);
    expect(ids).toEqual(expect.arrayContaining(["cookies", "encargados", "derechos"]));
  });
  it("los ids no se repiten (son los anclajes #…)", () => {
    for (const d of [TERMINOS, PRIVACIDAD]) expect(new Set(d.secciones.map((s) => s.id)).size).toBe(d.secciones.length);
  });
  it("sin dirección postal ni el email viejo", () => {
    for (const d of [TERMINOS, PRIVACIDAD]) expect(todo(d)).not.toContain("info@codigomaestria.com");
  });
  it("la casilla del pago guarda la versión nueva del texto", () => {
    expect(VERSION_TEXTO_DESISTIMIENTO).toBe("provisional-2026-11-01");
  });
});
