// Anexo A simplificado del contrato (pieza 2, 27 nov): lo que ya sabemos + los datos del alumno, sin pedir nada más.
import { describe, expect, it } from "vitest";
import { anexoDe, pagoDe, plazoDe, sumarMeses } from "@/lib/contratos/anexo";
import type { FilaOnboardingCompleta } from "@/lib/onboarding/estado";

const ob = (o: Partial<FilaOnboardingCompleta> = {}): FilaOnboardingCompleta => ({
  programa: "grupal", datos_en: "2026-11-27T10:00:00Z", agencia_vista_en: null, nombre_completo: "Ana García López",
  whatsapp: "+34600000000", pais: "España", direccion: "Calle Mayor 1", ciudad: "Madrid", region: "Madrid", codigo_postal: "28001",
  compra_como: "persona", empresa_nombre: null, empresa_cargo: null, mayor_edad: true, forma_pago: "unico", ...o,
});
const perfil = { email: "ana@ejemplo.com", fecha_alta: "2026-11-02T09:00:00Z" };

describe("anexoDe", () => {
  it("Grupal sin pago en Stripe: USD 1,997 en un pago", () => {
    const a = anexoDe({ perfil, onboarding: ob(), suscripcion: null });
    expect(a.programa).toBe("grupal");
    expect(a.precioTotal).toBe(199_700);
    expect(a.formaPago).toBe("unico");
    expect(a.cuotas).toEqual([{ fecha: "2026-11-02", centimos: 199_700 }]);
    expect(a.activacion).toBe("2026-11-02");
    expect(a.fin).toBe("2027-05-02");
  });
  it("completo en 3 cuotas de Stripe: total 2.100 y una cuota al mes", () => {
    const a = anexoDe({ perfil, onboarding: ob(), suscripcion: { opcion: "completo_3m", inicio: "2026-11-02T09:00:00Z" } });
    expect(a.precioTotal).toBe(210_000);
    expect(a.formaPago).toBe("plazos");
    expect(a.cuotas).toEqual([
      { fecha: "2026-11-02", centimos: 70_000 }, { fecha: "2026-12-02", centimos: 70_000 }, { fecha: "2027-01-02", centimos: 70_000 },
    ]);
  });
  it("completo en 4 cuotas semanales", () => {
    const a = anexoDe({ perfil, onboarding: ob(), suscripcion: { opcion: "completo_4s", inicio: "2026-11-02T09:00:00Z" } });
    expect(a.cuotas.map((c) => c.fecha)).toEqual(["2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23"]);
    expect(a.precioTotal).toBe(204_000);
  });
  it("VIP: USD 4,997", () => {
    expect(anexoDe({ perfil, onboarding: ob({ programa: "vip" }), suscripcion: null }).precioTotal).toBe(499_700);
  });
  it("VIP o Grupal a plazos fuera de Stripe: sin calendario inventado", () => {
    const a = anexoDe({ perfil, onboarding: ob({ forma_pago: "plazos" }), suscripcion: null });
    expect(a.formaPago).toBe("plazos");
    expect(a.cuotas).toEqual([]);
  });
  it("contratante empresa y domicilio en una línea", () => {
    const a = anexoDe({ perfil, onboarding: ob({ compra_como: "empresa", empresa_nombre: "Ana SL", empresa_cargo: "CEO" }), suscripcion: null });
    expect(a.contratante).toEqual({ tipo: "empresa", empresa: "Ana SL", cargo: "CEO" });
    expect(a.domicilio).toBe("Calle Mayor 1, Madrid, Madrid, 28001, España");
    expect(a.participante).toEqual({ nombre: "Ana García López", email: "ana@ejemplo.com", telefono: "+34600000000", mayorEdad: true });
  });
});

describe("sumarMeses (cláusula 2.1: «si no existe esa fecha, el último día del mes»)", () => {
  it("31 ene + 6 → 31 jul; 31 ago + 6 → 28 feb; 29 feb 2028 + 12 → 28 feb 2029", () => {
    expect(sumarMeses("2027-01-31", 6)).toBe("2027-07-31");
    expect(sumarMeses("2026-08-31", 6)).toBe("2027-02-28");
    expect(sumarMeses("2028-02-29", 12)).toBe("2029-02-28");
  });

  // 5b (1 dic): el Club firma su contrato; su Anexo A dice la cuota y que dura mientras pague
  it("Club mensual: USD 47 al mes, sin fecha de fin ni cuotas a autorizar", () => {
    const a = anexoDe({ perfil, onboarding: ob({ programa: "club", forma_pago: null }), suscripcion: { opcion: "club_mensual", inicio: "2026-11-05T09:00:00Z" } });
    expect(a.programa).toBe("club");
    expect(a.precioTotal).toBe(4_700);
    expect(a.renovacion).toBe("mes");
    expect(a.cuotas).toEqual([]);
    expect(a.fin).toBe("");
    expect(plazoDe(a)).toBe("Desde 2026-11-02, mientras mantengas la suscripción (cancelas cuando quieras)");
    expect(pagoDe(a)).toBe("USD 47 al mes, cobro automático en cada renovación");
  });
  it("Club anual: USD 470 al año", () => {
    const a = anexoDe({ perfil, onboarding: ob({ programa: "club" }), suscripcion: { opcion: "club_anual", inicio: "2026-11-05T09:00:00Z" } });
    expect([a.precioTotal, a.renovacion]).toEqual([47_000, "año"]);
    expect(pagoDe(a)).toBe("USD 470 al año, cobro automático en cada renovación");
  });
  it("Club sin suscripción (acceso dado por el equipo): sin cuota", () => {
    const a = anexoDe({ perfil, onboarding: ob({ programa: "club" }), suscripcion: null });
    expect([a.precioTotal, a.renovacion]).toEqual([0, null]);
    expect(pagoDe(a)).toBe("Sin cuota: acceso concedido por el equipo");
  });
  it("el completo no cambia: plazo con fecha de fin", () => {
    const a = anexoDe({ perfil, onboarding: ob(), suscripcion: null });
    expect(a.renovacion).toBeNull();
    expect(plazoDe(a)).toBe("Del 2026-11-02 al 2027-05-02");
  });
});
