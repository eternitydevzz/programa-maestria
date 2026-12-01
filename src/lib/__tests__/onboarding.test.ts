// Pantalla «Antes de empezar» (pieza 2, 27 nov): qué paso le falta a cada uno y qué datos se aceptan.
import { describe, expect, it } from "vitest";
import { esquemaDatosPara } from "@/lib/onboarding/esquema";
import { datosEditables, pasoPendiente, type FilaContrato, type FilaOnboarding } from "@/lib/onboarding/estado";

// Revisión final (28 nov): la acción guardarDatos se puede llamar a mano; un alumno que ya firmó podía cambiarse de VIP a
// Grupal él solo. Los datos solo se guardan cuando el paso pendiente es «datos» (el programa lo corrige el equipo).
describe("datosEditables", () => {
  it("solo en el paso «datos»", () => {
    expect(datosEditables("datos")).toBe(true);
    expect(datosEditables("contrato")).toBe(false);
    expect(datosEditables("agencia")).toBe(false);
    expect(datosEditables(null)).toBe(false);
  });
});

const V = "v2-2026-11-27";
const completo = { rol: "alumno" as const, plan: "completo" as const };
const club = { rol: "alumno" as const, plan: "membresia" as const };
const conDatos = (programa: FilaOnboarding["programa"], agencia = false): FilaOnboarding =>
  ({ programa, datos_en: "2026-11-27T10:00:00Z", agencia_vista_en: agencia ? "2026-11-27T10:05:00Z" : null });
const contrato = (o: Partial<FilaContrato> = {}): FilaContrato => ({ programa: "grupal", version: V, vigente: true, ...o });

describe("pasoPendiente", () => {
  it("el equipo no pasa por la pantalla", () => {
    expect(pasoPendiente({ rol: "admin", plan: null }, null, null, V)).toBeNull();
    expect(pasoPendiente({ rol: "editor", plan: null }, null, null, V)).toBeNull();
  });
  it("completo: datos → contrato → agencia → nada", () => {
    expect(pasoPendiente(completo, null, null, V)).toBe("datos");
    expect(pasoPendiente(completo, { ...conDatos("grupal"), datos_en: null }, null, V)).toBe("datos");
    expect(pasoPendiente(completo, conDatos(null), null, V)).toBe("datos");
    expect(pasoPendiente(completo, conDatos("grupal"), null, V)).toBe("contrato");
    expect(pasoPendiente(completo, conDatos("grupal"), contrato(), V)).toBe("agencia");
    expect(pasoPendiente(completo, conDatos("grupal", true), contrato(), V)).toBeNull();
  });
  it("si el equipo corrige Grupal ↔ VIP o cambia la versión, se vuelve a firmar", () => {
    expect(pasoPendiente(completo, conDatos("vip", true), contrato({ programa: "grupal" }), V)).toBe("contrato");
    expect(pasoPendiente(completo, conDatos("grupal", true), contrato({ version: "v1" }), V)).toBe("contrato");
    expect(pasoPendiente(completo, conDatos("grupal", true), contrato({ vigente: false }), V)).toBe("contrato");
  });
  it("contrato aplazado por el equipo: salta el contrato, pero no los datos ni la agencia", () => {
    const aplazado = (o: FilaOnboarding): FilaOnboarding => ({ ...o, contrato_aplazado: true });
    expect(pasoPendiente(completo, aplazado(conDatos("vip")), null, V)).toBe("agencia");
    expect(pasoPendiente(completo, aplazado(conDatos("vip", true)), null, V)).toBeNull();
    expect(pasoPendiente(completo, aplazado({ ...conDatos("vip"), datos_en: null }), null, V)).toBe("datos");
    expect(pasoPendiente(completo, { ...conDatos("vip"), contrato_aplazado: false }, null, V)).toBe("contrato");
  });
  it("el Club nunca firma: datos → agencia", () => {
    expect(pasoPendiente(club, null, null, V)).toBe("datos");
    expect(pasoPendiente(club, conDatos(null), null, V)).toBe("agencia");
    expect(pasoPendiente(club, conDatos(null, true), null, V)).toBeNull();
  });
});

describe("esquemaDatosPara", () => {
  const base = { nombre_completo: "Ana García López", whatsapp: "+34 600 000 000", pais: "España", direccion: "Calle Mayor 1",
    ciudad: "Madrid", region: "Madrid", codigo_postal: "28001", compra_como: "persona", empresa_nombre: "", empresa_cargo: "",
    mayor_edad: true, programa: "grupal", forma_pago: "unico" };
  it("acepta unos datos completos", () => {
    expect(esquemaDatosPara("completo").safeParse(base).success).toBe(true);
  });
  it("sin ser mayor de 18 no se guarda", () => {
    const r = esquemaDatosPara("completo").safeParse({ ...base, mayor_edad: false });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe("Debes ser mayor de 18 años");
  });
  it("si compra una empresa, hace falta su nombre", () => {
    const r = esquemaDatosPara("completo").safeParse({ ...base, compra_como: "empresa" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe("Escribe el nombre de la empresa");
  });
  it("el completo elige Grupal o VIP; el Club no", () => {
    expect(esquemaDatosPara("completo").safeParse({ ...base, programa: "" }).success).toBe(false);
    const club = esquemaDatosPara("membresia").safeParse({ ...base, programa: "vip" });
    expect(club.success && club.data.programa).toBeNull();
  });
});
