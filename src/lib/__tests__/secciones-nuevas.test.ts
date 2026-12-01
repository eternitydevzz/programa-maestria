// Contrato C1 (1 dic): 6 secciones nuevas; Bolsa y Mentor del completo (el Club ve candado); ocultas no existen.
import { describe, expect, it } from "vitest";
import { SECCIONES, accesoA, leerAjustes, porDefecto } from "../secciones/secciones";

const NUEVAS = ["carreras", "tareas", "bolsa", "canjear", "buzon", "mentor"] as const;

describe("secciones nuevas (C1)", () => {
  it("están en la lista", () => {
    for (const s of NUEVAS) expect(SECCIONES).toContain(s);
  });
  it("Bolsa y Mentor: el Club ve candado y el completo entra", () => {
    for (const s of ["bolsa", "mentor"] as const) {
      expect(accesoA(porDefecto(s), "membresia", false)).toBe("candado");
      expect(accesoA(porDefecto(s), "completo", false)).toBe("ve");
    }
  });
  it("Carreras, Tareas, Canjear y Buzón: los dos planes", () => {
    for (const s of ["carreras", "tareas", "canjear", "buzon"] as const) expect(accesoA(porDefecto(s), "membresia", false)).toBe("ve");
  });
  it("guardadas ocultas (como las deja la migración) no existen para el alumno; el equipo sí las ve", () => {
    const a = leerAjustes(Object.fromEntries(NUEVAS.map((s) => [s, { oculta: true }])));
    for (const s of NUEVAS) {
      expect(accesoA(a[s], "completo", false)).toBe("no_existe");
      expect(accesoA(a[s], "membresia", false)).toBe("no_existe");
      expect(accesoA(a[s], "completo", true)).toBe("ve");
    }
  });
});
