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
