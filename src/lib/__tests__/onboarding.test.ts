// Pantalla «Antes de empezar» (pieza 2, 27 nov): qué paso le falta a cada uno y qué datos se aceptan.
import { describe, expect, it } from "vitest";
import { esquemaDatosPara } from "@/lib/onboarding/esquema";
import { datosEditables, firmaContrato, pasoPendiente, type FilaContrato, type FilaOnboarding } from "@/lib/onboarding/estado";

// Revisión final (28 nov): la acción guardarDatos se puede llamar a mano; un alumno que ya firmó podía cambiarse de VIP a
// Grupal él solo. Los datos solo se guardan cuando el paso pendiente es el primero («preguntas», mejora 5, 1 dic).
describe("datosEditables", () => {
  it("solo en el paso «preguntas»", () => {
    expect(datosEditables("preguntas")).toBe(true);
    for (const p of ["contrato", "video", "grupo", "agencia", null] as const) expect(datosEditables(p)).toBe(false);
  });
});

const V = "v3-2026-12";
const completo = { rol: "alumno" as const, plan: "completo" as const };
const club = { rol: "alumno" as const, plan: "membresia" as const };
const T = "2026-12-01T10:00:00Z";
// Fila con todo hecho hasta donde se diga (mejoras 5 y 5b: preguntas → contrato → vídeo → grupo → agencia)
const fila = (programa: FilaOnboarding["programa"], o: Partial<FilaOnboarding> = {}): FilaOnboarding =>
  ({ programa, datos_en: T, dni: "X1234567", respuestas_en: T, video_visto_en: T, grupo_visto_en: T, agencia_vista_en: T, ...o });
const contrato = (o: Partial<FilaContrato> = {}): FilaContrato => ({ programa: "grupal", version: V, vigente: true, ...o });

describe("firmaContrato (5b: firman todos los alumnos)", () => {
  it("el Club y el completo firman; el equipo no", () => {
    expect(firmaContrato(club)).toBe(true);
    expect(firmaContrato(completo)).toBe(true);
    expect(firmaContrato({ rol: "admin", plan: null })).toBe(false);
    expect(firmaContrato({ rol: "revisor", plan: null })).toBe(false);
  });
});

describe("pasoPendiente", () => {
  it("el equipo no pasa por la pantalla", () => {
    expect(pasoPendiente({ rol: "admin", plan: null }, null, null, V)).toBeNull();
    expect(pasoPendiente({ rol: "editor", plan: null }, null, null, V)).toBeNull();
  });
  it("Club: preguntas → contrato → vídeo → grupo → agencia → nada", () => {
    const c = contrato({ programa: "club" });
    expect(pasoPendiente(club, null, null, V)).toBe("preguntas");
    expect(pasoPendiente(club, fila("club"), null, V)).toBe("contrato");
    expect(pasoPendiente(club, fila("club", { video_visto_en: null, grupo_visto_en: null, agencia_vista_en: null }), c, V)).toBe("video");
    expect(pasoPendiente(club, fila("club", { grupo_visto_en: null, agencia_vista_en: null }), c, V)).toBe("grupo");
    expect(pasoPendiente(club, fila("club", { agencia_vista_en: null }), c, V)).toBe("agencia");
    expect(pasoPendiente(club, fila("club"), c, V)).toBeNull();
  });
  it("completo: sin programa, sin DNI o sin respuestas, vuelve a las preguntas", () => {
    expect(pasoPendiente(completo, fila(null), contrato(), V)).toBe("preguntas");
    expect(pasoPendiente(completo, fila("grupal", { dni: null }), contrato(), V)).toBe("preguntas");
    expect(pasoPendiente(completo, fila("grupal", { datos_en: null }), contrato(), V)).toBe("preguntas");
    expect(pasoPendiente(completo, fila("grupal"), contrato(), V)).toBeNull();
  });
  it("quien ya había pasado «Antes de empezar» sin las 10 preguntas las ve primero y después firma la versión nueva", () => {
    const antiguo = fila("grupal", { dni: null, respuestas_en: null, video_visto_en: null, grupo_visto_en: null });
    expect(pasoPendiente(completo, antiguo, contrato({ version: "v2-2026-11-27" }), V)).toBe("preguntas");
    expect(pasoPendiente(completo, fila("grupal", { video_visto_en: null, grupo_visto_en: null }), contrato({ version: "v2-2026-11-27" }), V)).toBe("contrato");
  });
  it("si el equipo corrige Grupal ↔ VIP o cambia la versión, se vuelve a firmar", () => {
    expect(pasoPendiente(completo, fila("vip"), contrato({ programa: "grupal" }), V)).toBe("contrato");
    expect(pasoPendiente(completo, fila("grupal"), contrato({ version: "v1" }), V)).toBe("contrato");
    expect(pasoPendiente(completo, fila("grupal"), contrato({ vigente: false }), V)).toBe("contrato");
  });
  it("contrato aplazado por el equipo: salta el contrato, pero no las preguntas ni lo demás", () => {
    expect(pasoPendiente(completo, fila("vip", { contrato_aplazado: true, video_visto_en: null }), null, V)).toBe("video");
    expect(pasoPendiente(completo, fila("vip", { contrato_aplazado: true }), null, V)).toBeNull();
    expect(pasoPendiente(completo, fila("vip", { contrato_aplazado: true, respuestas_en: null }), null, V)).toBe("preguntas");
    expect(pasoPendiente(completo, fila("vip", { contrato_aplazado: false }), null, V)).toBe("contrato");
    expect(pasoPendiente(club, fila("club", { contrato_aplazado: true }), null, V)).toBeNull();
  });
});

describe("esquemaDatosPara", () => {
  const base = { nombre_completo: "Ana García López", whatsapp: "+34 600 000 000", pais: "España", direccion: "Calle Mayor 1",
    ciudad: "Madrid", region: "Madrid", codigo_postal: "28001", compra_como: "persona", empresa_nombre: "", empresa_cargo: "",
    mayor_edad: true, programa: "grupal", forma_pago: "unico", dni: "X1234567Z" };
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
  it("el completo elige Grupal o VIP; el Club no elige: su programa es «club» (5b)", () => {
    expect(esquemaDatosPara("completo").safeParse({ ...base, programa: "" }).success).toBe(false);
    const club = esquemaDatosPara("membresia").safeParse({ ...base, programa: "vip" });
    expect(club.success && club.data.programa).toBe("club");
  });
  it("DNI o pasaporte obligatorio, de 3 a 40 caracteres (5b)", () => {
    const sin = esquemaDatosPara("membresia").safeParse({ ...base, dni: "  " });
    expect(sin.success).toBe(false);
    expect(sin.error?.issues[0]?.message).toBe("Escribe tu DNI o pasaporte");
    expect(esquemaDatosPara("membresia").safeParse({ ...base, dni: "AB" }).success).toBe(false);
    expect(esquemaDatosPara("membresia").safeParse({ ...base, dni: "x".repeat(41) }).success).toBe(false);
    expect(esquemaDatosPara("completo").safeParse({ ...base, dni: " P1234567 " }).data?.dni).toBe("P1234567");
  });
});
