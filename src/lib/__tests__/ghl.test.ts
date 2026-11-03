// Fase C · GHL: solo 2 eventos (alta y cambios de acceso), con los mismos campos que el test que guardó Cristian (1 nov)
import { describe, expect, it } from "vitest";
import { motivoErrorGHL, payloadGHL, TIPOS_GHL } from "../ghl/payload";

const FECHA = "2026-11-02T00:00:00.000Z";
const PERSONA = { email: "ana@ejemplo.com", nombre: "Ana", whatsapp: "+15551234567", plan: "membresia", origen: "stripe" };

describe("payloadGHL", () => {
  it("alta: los 8 campos del test", () => {
    expect(payloadGHL("alta", PERSONA, FECHA)).toEqual({
      evento: "alta", email: "ana@ejemplo.com", nombre: "Ana", whatsapp: "+15551234567", plan: "membresia", origen: "stripe", fecha: FECHA, fuente: "programa-maestria",
    });
  });
  it("acceso: aviso_impago → pago_fallido, pausado y baja", () => {
    expect(payloadGHL("acceso", { ...PERSONA, estado: "aviso_impago" }, FECHA)?.evento).toBe("pago_fallido");
    expect(payloadGHL("acceso", { ...PERSONA, estado: "pausado" }, FECHA)?.evento).toBe("pausado");
    expect(payloadGHL("acceso", { ...PERSONA, estado: "baja" }, FECHA)?.evento).toBe("baja");
  });
  it("sin whatsapp ni origen: cadena vacía (GHL no recibe null)", () => {
    const p = payloadGHL("alta", { email: "a@b.com", nombre: "A", plan: "completo" }, FECHA);
    expect(p?.whatsapp).toBe("");
    expect(p?.origen).toBe("");
  });
  it("los demás tipos (módulo terminado, inactivo, nivel nuevo) y otros estados no se envían", () => {
    expect(payloadGHL("modulo_terminado", PERSONA, FECHA)).toBeNull();
    expect(payloadGHL("inactivo", PERSONA, FECHA)).toBeNull();
    expect(payloadGHL("nivel_nuevo", PERSONA, FECHA)).toBeNull();
    expect(payloadGHL("acceso", { ...PERSONA, estado: "activo" }, FECHA)).toBeNull();
    expect(payloadGHL("acceso", { ...PERSONA, estado: "cancela_al_final" }, FECHA)).toBeNull();
  });
  it("la cola solo coge alta y acceso", () => {
    expect([...TIPOS_GHL]).toEqual(["alta", "acceso"]);
  });
});

describe("motivoErrorGHL", () => {
  it("guarda el código y lo que contesta GHL (así se vio la falta de saldo del 3 nov)", () => {
    const cuerpo = '{"status":"Error: Billing failure",\n "message":"COMPANY does not have enough funds"}';
    expect(motivoErrorGHL(422, cuerpo)).toBe('GHL respondió 422: {"status":"Error: Billing failure", "message":"COMPANY does not have enough funds"}');
  });
  it("sin cuerpo, solo el código; y como mucho 300 caracteres del texto", () => {
    expect(motivoErrorGHL(500, "  ")).toBe("GHL respondió 500");
    expect(motivoErrorGHL(422, "x".repeat(1000))).toHaveLength("GHL respondió 422: ".length + 300);
  });
});
