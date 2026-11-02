// Pruebas de la lógica de la Fase 1 sin base de datos (plan técnico §12). La parte de RLS va en supabase/pruebas.
import { describe, expect, it } from "vitest";
import { desfaseMinutos, finDelDiaNY, inicioDelDiaNY } from "../horario";
import { destinoSeguro, esPublica } from "../rutas";
import { TIEMPO_MINIMO_MS, codigo6, email, esCorreoDePrueba, nombre, pareceBot, whatsapp } from "../validacion";

describe("rutas", () => {
  it("solo deja volver a rutas internas", () => {
    expect(destinoSeguro("/classroom/m01/01")).toBe("/classroom/m01/01");
    expect(destinoSeguro("//evil.com")).toBe("/inicio");
    expect(destinoSeguro("/\\evil.com")).toBe("/inicio");
    expect(destinoSeguro("https://evil.com")).toBe("/inicio");
    expect(destinoSeguro(undefined)).toBe("/inicio");
  });
  it("sabe qué páginas son públicas", () => {
    for (const r of ["/login", "/solicitar-acceso", "/recuperar", "/crear-clave", "/auth/confirmar", "/api/webhooks/stripe", "/api/pago/checkout", "/api/cron/accesos", "/certificado/ABC"]) expect(esPublica(r)).toBe(true);
    for (const r of ["/inicio", "/classroom", "/admin/solicitudes", "/api/maestro", "/api/pago/portal", "/loginx"]) expect(esPublica(r)).toBe(false);
  });
});

describe("validación", () => {
  it("normaliza el WhatsApp internacional y lo deja vacío si no hay", () => {
    expect(whatsapp.parse("+34 600 000 000")).toBe("+34600000000");
    expect(whatsapp.parse("+1 (305) 555-0100")).toBe("+13055550100");
    expect(whatsapp.parse("")).toBeNull();
    expect(whatsapp.safeParse("600000000").success).toBe(false);
  });
  it("valida email, nombre y código", () => {
    expect(email.parse("  Ana@Ejemplo.COM ")).toBe("ana@ejemplo.com");
    expect(email.safeParse("no-es-email").success).toBe(false);
    expect(nombre.safeParse("A").success).toBe(false);
    expect(codigo6.safeParse("12345").success).toBe(false);
    expect(codigo6.parse(" 004213 ")).toBe("004213");
  });
  it("reconoce las cuentas de prueba", () => {
    expect(esCorreoDePrueba("alumna@test.dev")).toBe(true);
    expect(esCorreoDePrueba("ana@test.com")).toBe(true);
    expect(esCorreoDePrueba("ana@testing.com")).toBe(false);
    expect(esCorreoDePrueba("ana@gmail.com")).toBe(false);
  });
  it("un email real con +prueba también es de prueba (recibe la invitación; Cristian, 1 nov)", () => {
    expect(esCorreoDePrueba("info+prueba@eternity.llc")).toBe(true);
    expect(esCorreoDePrueba("INFO+Prueba@eternity.llc")).toBe(true);
    expect(esCorreoDePrueba("info+prueba2@eternity.llc")).toBe(true);
    expect(esCorreoDePrueba("info+alumno@eternity.llc")).toBe(false);
    expect(esCorreoDePrueba("prueba@eternity.llc")).toBe(false);
    expect(esCorreoDePrueba("info@prueba.com")).toBe(false);
  });
  it("antibots: campo trampa y tiempo mínimo", () => {
    const ahora = 1_000_000_000;
    expect(pareceBot("http://spam", ahora - 10_000, ahora)).toBe(true);
    expect(pareceBot("", ahora - 500, ahora)).toBe(true);
    expect(pareceBot("", "", ahora)).toBe(true);
    expect(pareceBot("", ahora - TIEMPO_MINIMO_MS - 1, ahora)).toBe(false);
  });
});

describe("hora de Nueva York", () => {
  it("tiene en cuenta el horario de verano", () => {
    expect(desfaseMinutos("America/New_York", new Date("2027-01-15T12:00:00Z"))).toBe(-300);
    expect(desfaseMinutos("America/New_York", new Date("2027-07-15T12:00:00Z"))).toBe(-240);
  });
  it("el fin del día es a las 23:59:59 de Nueva York", () => {
    expect(finDelDiaNY("2027-01-15").toISOString()).toBe("2027-01-16T04:59:59.000Z");
    expect(finDelDiaNY("2027-07-15").toISOString()).toBe("2027-07-16T03:59:59.000Z");
    expect(inicioDelDiaNY("2026-11-02").toISOString()).toBe("2026-11-02T05:00:00.000Z");
  });
});
