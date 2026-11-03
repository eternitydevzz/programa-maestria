// «Semana tipo» del Calendario (Cristian, 3 nov): cada día con el título de su próximo directo, no el general
import { describe, expect, it } from "vitest";
import { tituloDelDia } from "../directos/horario";

describe("tituloDelDia", () => {
  const ahora = Date.parse("2026-11-03T12:00:00Z");   // martes
  const directos = [
    { titulo: "Viejo del lunes", inicio: "2026-11-02T00:00:00Z", duracion_min: 60 },    // domingo 19:00 NY, ya pasó
    { titulo: "Sesión técnica", inicio: "2026-11-05T00:00:00Z", duracion_min: 60 },    // miércoles 4 nov 19:00 NY
    { titulo: "Ventas en vivo", inicio: "2026-11-07T00:00:00Z", duracion_min: 60 },    // viernes 6 nov 19:00 NY
    { titulo: "Lunes que viene", inicio: "2026-11-10T00:00:00Z", duracion_min: 60 },   // lunes 9 nov 19:00 NY
  ];
  it("el título del próximo directo de ese día en Nueva York", () => {
    expect(tituloDelDia(directos, 3, ahora)).toBe("Sesión técnica");
    expect(tituloDelDia(directos, 5, ahora)).toBe("Ventas en vivo");
    expect(tituloDelDia(directos, 1, ahora)).toBe("Lunes que viene");
  });
  it("sin directo programado ese día (o ya pasado), «Directo»", () => {
    expect(tituloDelDia(directos, 0, ahora)).toBe("Directo");
    expect(tituloDelDia([], 1, ahora)).toBe("Directo");
  });
});
