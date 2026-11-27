// Popup «¡Nuevo módulo desbloqueado!» (Fase 5, 27 nov): cuándo toca enseñarlo y cómo se leen los módulos nuevos que
// devuelve la base (mis_modulos_nuevos). Nunca tapa a la bienvenida ni a la celebración de nivel (commit cbdeb40).
import { describe, expect, it } from "vitest";
import { modulosNuevosDe, tocaCelebrarModulos } from "@/lib/modulos/celebracion";

const listo = { esAlumno: true, conAcceso: true, bienvenidaVista: true, nivelPendiente: false };

describe("tocaCelebrarModulos", () => {
  it("alumno con acceso, bienvenida vista y sin nivel pendiente: toca", () => {
    expect(tocaCelebrarModulos(listo)).toBe(true);
  });
  it("al equipo no le sale", () => {
    expect(tocaCelebrarModulos({ ...listo, esAlumno: false })).toBe(false);
  });
  it("sin acceso (pausado o vencido) no sale", () => {
    expect(tocaCelebrarModulos({ ...listo, conAcceso: false })).toBe(false);
  });
  it("no tapa a la bienvenida", () => {
    expect(tocaCelebrarModulos({ ...listo, bienvenidaVista: false })).toBe(false);
  });
  it("no tapa a la celebración de nivel", () => {
    expect(tocaCelebrarModulos({ ...listo, nivelPendiente: true })).toBe(false);
  });
});

describe("modulosNuevosDe", () => {
  const m02 = { id: "6f1c1a52-6a4f-4c51-9d3a-2b9e1f0c7a11", titulo: "Claude Code", slug: "m02", portada: "/portadas/m02.jpg" };
  it("lee la lista de la base", () => {
    expect(modulosNuevosDe([m02])).toEqual([m02]);
  });
  it("portada vacía (null) vale", () => {
    expect(modulosNuevosDe([{ ...m02, portada: null }])).toEqual([{ ...m02, portada: null }]);
  });
  it("si la base devuelve algo raro, no hay popup (y no rompe la página)", () => {
    expect(modulosNuevosDe(null)).toEqual([]);
    expect(modulosNuevosDe({ error: "x" })).toEqual([]);
    expect(modulosNuevosDe([{ id: "no-es-uuid", titulo: "X", slug: "x", portada: null }])).toEqual([]);
  });
});
