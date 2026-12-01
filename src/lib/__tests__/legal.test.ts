// Fase C · Textos legales provisionales (Cristian, 1 nov), desde el 1 dic a nombre de AdaptWaves LLC, contacto info@eternity.llc, sin
// dirección (la pone el abogado). Términos con la renuncia al desistimiento; Privacidad con las cookies.
import { describe, expect, it } from "vitest";
import { PRIVACIDAD, TERMINOS } from "../legal/textos";
import { VERSION_TEXTO_DESISTIMIENTO } from "../pagos/precios";

const todo = (d: typeof TERMINOS) => d.secciones.flatMap((s) => [s.h, ...s.p]).join(" ");

describe("textos legales", () => {
  // Decisión «Empresa en los legales» (Cristian, 30 nov): AdaptWaves LLC, ley de New Jersey (mejora 5d, 1 dic)
  it("los dos nombran a AdaptWaves LLC (nunca Eternity Group) y su contacto, y dicen que son provisionales", () => {
    for (const d of [TERMINOS, PRIVACIDAD]) {
      expect(todo(d)).toContain("AdaptWaves LLC");
      expect(todo(d)).not.toContain("Eternity Group");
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
    expect(VERSION_TEXTO_DESISTIMIENTO).toBe("provisional-2026-12-01");
  });
  it("Privacidad: dice que se guardan el DNI o pasaporte (solo lo ve el equipo) y las respuestas del onboarding", () => {
    const datos = PRIVACIDAD.secciones.find((s) => s.id === "datos")!.p.join(" ");
    expect(datos).toContain("DNI o pasaporte");
    expect(datos).toContain("solo lo ve el equipo");
    expect(datos).toContain("respuestas del onboarding");
  });
  // 1 dic: los Términos decían «ningún reembolso» y el contrato del completo da 14 días de prueba con devolución (cláusula
  // 4.1) y una liquidación proporcional si termina antes (4.4). Manda el contrato firmado
  it("reembolsos: el Club no tiene; el programa completo, los de su contrato (14 días de prueba)", () => {
    const r = TERMINOS.secciones.find((s) => s.id === "reembolsos")!.p.join(" ");
    expect(r).not.toContain("de ningún plan");
    expect(r).toContain("14 días");
    expect(r).toContain("contrato");
    expect(todo(TERMINOS)).not.toContain("te comprometes a pagarlos todos aunque dejes de usar la plataforma");
    expect(todo(TERMINOS)).toContain("tu contrato firmado manda");
  });
});
