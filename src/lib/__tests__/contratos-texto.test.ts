// Texto del contrato v2 (27 nov): AdaptWaves LLC en los dos contratos y ley de New Jersey en lugar de Florida (Jose).
// Sale del PDF «0. Contratos Mentoring MaestrIA.pdf» (versión 06/10/2026) con los cambios de «Cambios del contrato».
import { describe, expect, it } from "vitest";
import { textoContrato, textoPlano, VERSION_CONTRATO, type Programa } from "@/lib/contratos/textos";

const PROGRAMAS: Programa[] = ["grupal", "vip"];

describe("texto del contrato v2", () => {
  it.each(PROGRAMAS)("%s: AdaptWaves LLC y New Jersey, sin rastro de TRUDSALES ni de Florida", (p) => {
    const t = textoPlano(textoContrato(p));
    expect(t).not.toContain("TRUDSALES");
    expect(t).not.toContain("Florida");
    expect(t).toContain("AdaptWaves LLC");
    expect(t).toContain("36-5124360");
    expect(t).toContain("New Jersey");
    expect(t).toContain(VERSION_CONTRATO);
  });

  it.each(PROGRAMAS)("%s: la firma electrónica cita E-SIGN y la ley de New Jersey, con copia en papel y retirada del consentimiento", (p) => {
    const t = textoPlano(textoContrato(p));
    expect(t).toContain("15 U.S.C. 7001");
    expect(t).toContain("N.J.S.A. 12A:12");
    expect(t).toContain("copia en papel");
    expect(t).toContain("retirar su consentimiento");
  });

  it.each(PROGRAMAS)("%s: los plazos dicen la verdad (ya no «no se añaden cargos por financiación») y sin «en lo legalmente permitido»", (p) => {
    const t = textoPlano(textoContrato(p));
    expect(t).not.toContain("No se añaden cargos por financiación");
    expect(t).toContain("Cada forma de pago tiene su precio total");
    expect(t).not.toContain("En lo legalmente permitido");
  });

  it("precios y cláusulas de cada programa", () => {
    const g = textoContrato("grupal"), v = textoContrato("vip");
    expect(textoPlano(g)).toContain("USD 1,997");
    expect(textoPlano(v)).toContain("USD 4,997");
    expect(textoPlano(v)).toContain("veinticuatro (24) llamadas");
    expect(g.clausulas).toHaveLength(30);
    expect(v.clausulas).toHaveLength(33);
    expect(g.secciones.map((s) => s.num)).toEqual(["1", "2", "3", "4", "5", "6", "7", "8"]);
  });

  it("el nombre de marca es «Código Maestria» (manual de marca)", () => {
    for (const p of PROGRAMAS) {
      const t = textoPlano(textoContrato(p));
      expect(t).toContain("Código Maestria");
      expect(t).not.toContain("Código Maestría");
      expect(t).not.toContain("MaestrIA");
    }
  });

  // Revisión final (28 nov; Jose: «info@eternity.llc»): el PDF original decía info@codigomaestria.com, que la app llama
  // «el email viejo» (legal.test.ts). Para bajas, garantía y avisos va el contacto vigente de los textos legales.
  it("el email de contacto es info@eternity.llc, nunca el viejo", () => {
    for (const p of PROGRAMAS) {
      const t = textoPlano(textoContrato(p));
      expect(t).toContain("info@eternity.llc");
      expect(t).not.toContain("info@codigomaestria.com");
    }
  });
});
