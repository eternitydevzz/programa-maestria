// El equipo revisa lo que eligió el alumno (Grupal o VIP) y lo corrige si no cuadra (Jose, 27 nov). Si el contrato
// vigente es del otro programa, deja de valer y el alumno tiene que firmar el correcto la próxima vez que entre.
import { describe, expect, it } from "vitest";
import { esquemaCorregirPrograma, trasCorregirPrograma } from "@/lib/onboarding/estado";

describe("corregir el programa desde el panel", () => {
  it("si el contrato vigente es del otro programa, deja de valer", () => {
    expect(trasCorregirPrograma("vip", { programa: "grupal" })).toEqual({ desactivarContrato: true });
  });
  it("si ya era de ese programa o no hay contrato, no se toca", () => {
    expect(trasCorregirPrograma("vip", { programa: "vip" })).toEqual({ desactivarContrato: false });
    expect(trasCorregirPrograma("grupal", null)).toEqual({ desactivarContrato: false });
  });
  it("solo acepta un alumno (uuid) y grupal o vip", () => {
    expect(esquemaCorregirPrograma.safeParse({ alumno: "6b9c86e7-e389-4ad6-b8e8-f60871d5c910", programa: "vip" }).success).toBe(true);
    expect(esquemaCorregirPrograma.safeParse({ alumno: "x", programa: "vip" }).success).toBe(false);
    expect(esquemaCorregirPrograma.safeParse({ alumno: "6b9c86e7-e389-4ad6-b8e8-f60871d5c910", programa: "club" }).success).toBe(false);
  });
});
