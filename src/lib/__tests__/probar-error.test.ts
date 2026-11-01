// Interruptor para provocar la página de error en academy (Cristian, 1 nov): solo una cuenta de prueba con ?probar-error=1
import { describe, expect, it } from "vitest";
import { debeProvocarError } from "../probar-error";

describe("debeProvocarError", () => {
  it("cuenta de prueba con probar-error=1: sí", () => {
    expect(debeProvocarError({ es_prueba: true }, "1")).toBe(true);
  });
  it("cuenta real, sin parámetro u otro valor: no", () => {
    expect(debeProvocarError({ es_prueba: false }, "1")).toBe(false);
    expect(debeProvocarError({ es_prueba: true }, undefined)).toBe(false);
    expect(debeProvocarError({ es_prueba: true }, "si")).toBe(false);
    expect(debeProvocarError(null, "1")).toBe(false);
  });
});
