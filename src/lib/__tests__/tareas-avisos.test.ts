// Mejoras 15 y 8 (2 dic): orden de «Mis tareas» y qué popup toca.
import { describe, expect, it } from "vitest";
import { elegirAviso, hoyEn, semanaIso } from "../avisos/elegir";
import { agruparTareas, ordenarTareas, porHacer, type Tarea } from "../tareas/tareas";

const t = (o: Partial<Tarea>): Tarea => ({ origen: "clase", id: "x", titulo: "T", detalle: "", enlace: null, grupo: "M", orden: 10, estado: "pendiente", marcable: true, ...o });

describe("Mis tareas", () => {
  it("por grupo; dentro, devueltas y pendientes antes que hechas; clases por número", () => {
    const l = ordenarTareas([t({ id: "a", num: "02", estado: "hecha" }), t({ id: "b", num: "03" }), t({ id: "c", num: "01", estado: "devuelta" }), t({ id: "d", grupo: "Del equipo", orden: 0 })]);
    expect(l.map((x) => x.id)).toEqual(["d", "c", "b", "a"]);
    expect(agruparTareas(l).map((g) => g.grupo)).toEqual(["Del equipo", "M"]);
    expect(porHacer(l)).toBe(3);
  });
});

describe("Avisos", () => {
  const base = { hoy: "2026-12-02", vistos: [], zona: "Europe/Madrid", directo: null, siguiente: { titulo: "C", num: "04", modulo: "M", enlace: "/c" }, test: { titulo: "Test", puntos: 50, enlace: "/t" }, semanal: { hechasSemana: 2, tareas: 1, pasos: [{ texto: "x", enlace: "/c" }] } };
  it("semana ISO", () => {
    expect(semanaIso("2026-12-02")).toBe("2026-W49");
    expect(semanaIso("2027-01-01")).toBe("2026-W53");
    expect(semanaIso("2026-01-01")).toBe("2026-W01");
  });
  it("hoy en la zona del alumno", () => {
    expect(hoyEn("America/New_York", new Date("2026-12-02T03:00:00Z"))).toBe("2026-12-01");
  });
  it("orden: directo > semanal > test > sigue", () => {
    expect(elegirAviso({ ...base, directo: { id: "d1", titulo: "Directo", minutos: 8 } })?.tipo).toBe("directo");
    expect(elegirAviso(base)?.tipo).toBe("semanal");
    expect(elegirAviso({ ...base, semanal: null })?.tipo).toBe("test");
    expect(elegirAviso({ ...base, semanal: null, test: null })?.tipo).toBe("sigue");
  });
  it("cada uno una vez por su clave, y como mucho uno al día (el directo aparte)", () => {
    const ayer = [{ tipo: "semanal" as const, clave: "2026-W49", visto_en: "2026-12-01T10:00:00Z" }];
    expect(elegirAviso({ ...base, vistos: ayer })?.tipo).toBe("test");
    const hoy = [{ tipo: "semanal" as const, clave: "2026-W49", visto_en: "2026-12-02T10:00:00Z" }];
    expect(elegirAviso({ ...base, vistos: hoy })).toBeNull();
    expect(elegirAviso({ ...base, vistos: hoy, directo: { id: "d1", titulo: "D", minutos: 3 } })?.tipo).toBe("directo");
    expect(elegirAviso({ ...base, vistos: [{ tipo: "directo", clave: "d1", visto_en: "2026-12-02T10:00:00Z" }], directo: { id: "d1", titulo: "D", minutos: 3 } })?.tipo).toBe("semanal");
  });
});
