// Sistemas a mano al lanzar (Cristian, 1 nov): el panel enseña quién del completo espera acceso a GitHub
import { describe, expect, it } from "vitest";
import { esperanGithub } from "../sistemas/github";

const base = { id: "1", nombre: "Ana", email: "ana@ejemplo.com", plan: "completo", estado: "activo", github_usuario: "ana-dev", github_estado: "sin_pedir" };

describe("esperanGithub", () => {
  it("el completo con usuario y sin invitar, sí", () => {
    expect(esperanGithub([base]).map((f) => f.id)).toEqual(["1"]);
  });
  it("sin usuario, ya invitado, del Club o sin acceso, no", () => {
    expect(esperanGithub([
      { ...base, id: "a", github_usuario: null },
      { ...base, id: "b", github_usuario: "" },
      { ...base, id: "c", github_estado: "invitado" },
      { ...base, id: "d", github_estado: "dentro" },
      { ...base, id: "e", plan: "membresia" },
      { ...base, id: "f", estado: "pausado" },
      { ...base, id: "g", estado: "baja" },
    ])).toEqual([]);
  });
  it("con impago avisado o cancelando al final, todavía tiene acceso: sí", () => {
    expect(esperanGithub([{ ...base, estado: "aviso_impago" }, { ...base, id: "2", estado: "cancela_al_final" }]).length).toBe(2);
  });
});
