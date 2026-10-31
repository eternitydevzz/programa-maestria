// Pruebas de la lógica de pagos (plan técnico §12): precios, descuento al subir de plan y fechas del completo.
import { describe, expect, it } from "vitest";
import { descuentoSubida, finCompleto, finPorCancelacion, sumarMeses } from "../pagos/fechas";
import { OPCIONES, dolares, esOpcion, totalCentimos } from "../pagos/precios";

describe("precios (§2.1 del plan)", () => {
  it("cada forma de pago cobra lo que toca", () => {
    expect(OPCIONES.club_mensual.centimos).toBe(4_700);
    expect(OPCIONES.club_anual.centimos).toBe(47_000);
    expect(totalCentimos(OPCIONES.completo_unico)).toBe(199_700);
    expect(totalCentimos(OPCIONES.completo_2m)).toBe(204_000);
    expect(totalCentimos(OPCIONES.completo_3m)).toBe(210_000);
    expect(totalCentimos(OPCIONES.completo_4s)).toBe(204_000);
    expect(totalCentimos(OPCIONES.completo_8s)).toBe(208_000);
    expect(OPCIONES.completo_4s.intervalo).toBe("week");
    expect(OPCIONES.completo_3m.intervalo).toBe("month");
  });
  it("formato y validación", () => {
    expect(dolares(199_700)).toBe("$1.997");
    expect(dolares(4_700)).toBe("$47");
    expect(esOpcion("completo_8s")).toBe(true);
    expect(esOpcion("completo_9s")).toBe(false);
  });
});

describe("descuento al subir del Club al completo", () => {
  const inicio = new Date("2027-01-01T00:00:00Z");
  const fin = new Date("2028-01-01T00:00:00Z");
  it("Club mensual: el último mes entero ($47)", () => {
    expect(descuentoSubida({ periodo: "mensual", pagadoCentimos: 4_700, inicio, fin: new Date("2027-02-01T00:00:00Z"), ahora: new Date("2027-01-20T00:00:00Z") })).toBe(4_700);
  });
  it("Club anual: la parte del año sin usar", () => {
    // Quedan 4 de 12 meses aprox. → ~1/3 de $470 (el plan pone el ejemplo de 4/12 ≈ $157)
    const ahora = new Date("2027-09-01T00:00:00Z");
    const d = descuentoSubida({ periodo: "anual", pagadoCentimos: 47_000, inicio, fin, ahora });
    expect(d).toBeGreaterThan(15_400);
    expect(d).toBeLessThan(15_900);
  });
  it("nunca más de lo pagado ni negativo", () => {
    expect(descuentoSubida({ periodo: "anual", pagadoCentimos: 47_000, inicio, fin, ahora: new Date("2026-06-01T00:00:00Z") })).toBe(47_000);
    expect(descuentoSubida({ periodo: "anual", pagadoCentimos: 47_000, inicio, fin, ahora: new Date("2029-01-01T00:00:00Z") })).toBe(0);
    expect(descuentoSubida({ periodo: "mensual", pagadoCentimos: 0, inicio, fin, ahora: inicio })).toBe(0);
  });
});

describe("fin del programa completo", () => {
  it("6 meses desde el primer pago", () => {
    expect(finCompleto({ accesoActual: null, ahora: new Date("2026-10-30T10:00:00Z"), meses: 6 }).toISOString()).toBe("2027-04-30T10:00:00.000Z");
  });
  it("al renovar antes de acabar, se suma desde el fin actual", () => {
    expect(finCompleto({ accesoActual: new Date("2027-04-30T10:00:00Z"), ahora: new Date("2027-04-01T00:00:00Z"), meses: 6 }).toISOString()).toBe("2027-10-30T10:00:00.000Z");
  });
  it("31 de agosto + 6 meses = fin de febrero (no 3 de marzo)", () => {
    expect(sumarMeses(new Date("2027-08-31T12:00:00Z"), 6).toISOString()).toBe("2028-02-29T12:00:00.000Z");
  });
});

describe("cancelar al final del periodo", () => {
  const fin = "2026-11-30T19:52:54.000Z";
  const cancelAt = Date.parse(fin) / 1000;
  it("portal de Stripe: cancel_at con la fecha (cancel_at_period_end sigue en false)", () => {
    expect(finPorCancelacion({ cancel_at: cancelAt, cancel_at_period_end: false, schedule: null }, fin)).toBe(fin);
  });
  it("API: cancel_at_period_end → fin del periodo", () => {
    expect(finPorCancelacion({ cancel_at: null, cancel_at_period_end: true, schedule: null }, fin)).toBe(fin);
  });
  it("plazos: el schedule pone cancel_at tras la última cuota, y eso no es una cancelación", () => {
    expect(finPorCancelacion({ cancel_at: Date.parse("2026-12-31T00:00:00Z") / 1000, cancel_at_period_end: false, schedule: "sub_sched_1" }, fin)).toBeNull();
  });
  it("sin cancelar, o al quitar la cancelación → null", () => {
    expect(finPorCancelacion({ cancel_at: null, cancel_at_period_end: false, schedule: null }, fin)).toBeNull();
  });
});
