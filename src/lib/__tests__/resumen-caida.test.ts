import { describe, expect, it } from "vitest";
import { mayorCaida } from "@/components/panel/Resumen";

describe("Resumen · la mayor caída entre módulos seguidos", () => {
  it("encuentra la bajada más grande", () => {
    expect(mayorCaida([{ codigo: "M01", avance: 82 }, { codigo: "M02", avance: 61 }, { codigo: "M03", avance: 38 }, { codigo: "M04", avance: 29 }]))
      .toEqual({ de: "M02", a: "M03", puntos: 23 });
  });
  it("sin bajadas (o con un solo módulo) no hay caída", () => {
    expect(mayorCaida([{ codigo: "M01", avance: 10 }, { codigo: "M02", avance: 20 }])).toBeNull();
    expect(mayorCaida([{ codigo: "M01", avance: 50 }])).toBeNull();
    expect(mayorCaida([])).toBeNull();
  });
});
