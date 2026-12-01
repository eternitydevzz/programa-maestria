// Mejora 7 (1 dic): popup de solicitudes para el admin (maqueta B, «una a una», elegida por Cristian).
import { describe, expect, it } from "vitest";
import { formAceptar, haceHoras, vePopupSolicitudes } from "@/lib/avisos/solicitudes";

const ID = "6b9c86e7-e389-4ad6-b8e8-f60871d5c910";

describe("quién ve el popup", () => {
  it("solo un admin, y solo si hay solicitudes pendientes", () => {
    expect(vePopupSolicitudes("admin", 2)).toBe(true);
    expect(vePopupSolicitudes("admin", 0)).toBe(false);
    for (const rol of ["alumno", "editor", "revisor"] as const) expect(vePopupSolicitudes(rol, 5)).toBe(false);
    expect(vePopupSolicitudes(null, 5)).toBe(false);
  });
});

describe("aceptar (D3: pide plan y fecha de fin, como el panel)", () => {
  it("sin plan elegido no se acepta", () => {
    expect(formAceptar(ID, "", "")).toBeNull();
    expect(formAceptar(ID, "vip", "")).toBeNull();
  });
  it("con plan: los mismos campos que el formulario del panel (ids, plan, acceso_hasta)", () => {
    const f = formAceptar(ID, "completo", "2027-06-01")!;
    expect(f.getAll("ids")).toEqual([ID]);
    expect(f.get("plan")).toBe("completo");
    expect(f.get("acceso_hasta")).toBe("2027-06-01");
    expect(formAceptar(ID, "membresia", "")!.get("acceso_hasta")).toBe("");   // vacío = Club mientras pague, como el panel
  });
});

describe("cuándo la pidió", () => {
  const ahora = new Date("2026-12-01T12:00:00Z").getTime();
  it("minutos, horas o días", () => {
    expect(haceHoras("2026-12-01T11:50:00Z", ahora)).toBe("Hace un momento");
    expect(haceHoras("2026-12-01T10:00:00Z", ahora)).toBe("Hace 2 h");
    expect(haceHoras("2026-11-30T09:00:00Z", ahora)).toBe("Ayer");
    expect(haceHoras("2026-11-27T12:00:00Z", ahora)).toBe("Hace 4 días");
  });
});
