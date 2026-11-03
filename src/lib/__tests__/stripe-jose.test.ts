// Fallos que encontró José al conectar Stripe en modo prueba (STRIPE-JOSE.md, 31 oct). El recorrido completo con
// eventos firmados está en scripts/probar-webhooks.mjs (G2, G3 y G4).
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { esCheckoutAjeno, fechaCancelacion } = await import("@/lib/pagos/webhook");

const fin = "2026-11-30T19:37:00.000Z";
const finSeg = Date.parse(fin) / 1000;

describe("cancelar al final del periodo (4.6.5)", () => {
  it("el portal con la API nueva: cancel_at puesto y cancel_at_period_end en false", () => {
    expect(fechaCancelacion({ cancel_at: finSeg, cancel_at_period_end: false }, fin, "mensual")).toBe(fin);
  });
  it("la forma vieja: cancel_at_period_end en true", () => {
    expect(fechaCancelacion({ cancel_at: null, cancel_at_period_end: true }, fin, "anual")).toBe(fin);
  });
  it("sin cancelar o al quitar la cancelación: null", () => {
    expect(fechaCancelacion({ cancel_at: null, cancel_at_period_end: false }, fin, "mensual")).toBeNull();
  });
  it("los plazos se cancelan solos con su schedule: no cuentan", () => {
    expect(fechaCancelacion({ cancel_at: finSeg, cancel_at_period_end: false }, fin, "plazos")).toBeNull();
  });
});

describe("pagos de otras apps de la misma cuenta de Stripe", () => {
  it("sin metadata.opcion no es nuestro", () => {
    expect(esCheckoutAjeno({ metadata: {} })).toBe(true);
    expect(esCheckoutAjeno({ metadata: null })).toBe(true);
    expect(esCheckoutAjeno({ metadata: { app: "propai" } })).toBe(true);
  });
  it("con opcion sí es nuestro (si la opción no es válida, sigue dando error)", () => {
    expect(esCheckoutAjeno({ metadata: { opcion: "club_mensual" } })).toBe(false);
    expect(esCheckoutAjeno({ metadata: { opcion: "inventada" } })).toBe(false);
  });
});

// Cancelación al momento desde Stripe (3 nov): el alumno del Club se quedaba activo para siempre (sin acceso_hasta)
describe("suscripción borrada: qué pasa con el acceso", async () => {
  const { accesoAlBorrar } = await import("@/lib/pagos/webhook");
  const club = { plan: "membresia", periodo: "mensual", cuotas_total: null, cuotas_pagadas: 1, impago_desde: null, perfiles: { plan: "membresia", estado: "activo" } };
  it("Club cancelado al momento: conserva el acceso hasta el fin del mes pagado (Cristian, 3 nov)", () => {
    expect(accesoAlBorrar(club, "cancellation_requested", fin)).toEqual({ accesoHasta: fin });
  });
  it("Club sin fecha de fin: se pausa ya (no se queda activo para siempre)", () => {
    expect(accesoAlBorrar(club, null, null)).toEqual({ pausar: true });
  });
  it("por impago: se pausa ya", () => {
    expect(accesoAlBorrar({ ...club, impago_desde: "2026-11-01T00:00:00Z" }, null, fin)).toEqual({ pausar: true });
    expect(accesoAlBorrar(club, "payment_failed", fin)).toEqual({ pausar: true });
  });
  it("ya tenía la cancelación al final del periodo: no cambia (el cron lo pausa en su fecha)", () => {
    expect(accesoAlBorrar({ ...club, perfiles: { plan: "membresia", estado: "cancela_al_final" } }, null, fin)).toBeNull();
  });
  it("subió del Club al completo: el Club se borra y su acceso del completo no se toca", () => {
    expect(accesoAlBorrar({ ...club, perfiles: { plan: "completo", estado: "activo" } }, "cancellation_requested", fin)).toBeNull();
  });
  it("plazos del completo pagados: no cambia nada (manda acceso_hasta)", () => {
    expect(accesoAlBorrar({ ...club, plan: "completo", periodo: "plazos", cuotas_total: 2, cuotas_pagadas: 2, perfiles: { plan: "completo", estado: "activo" } }, null, fin)).toBeNull();
  });
});
