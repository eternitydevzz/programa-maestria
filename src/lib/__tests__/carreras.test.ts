// Carreras (mejora 17): lo que enseña cada nivel según su estado del servidor.
import { describe, expect, it } from "vitest";
import { botonNivel, cuenta, fechaCorta, mensajeError, type Nivel } from "@/lib/carreras/juego";

const n = (o: Partial<Nivel> = {}): Nivel => ({ modo: "superviviente", nivel: 1, superadas: 0, bloqueado_hasta: null, espera_hasta: null, listo: true,
  total: 5, puntos: 50, segundos: 10, ...o });
const AHORA = new Date("2026-12-02T15:00:00Z").getTime();

describe("botón de cada nivel", () => {
  it("abierto: «Jugar»", () => {
    expect(botonNivel(n(), AHORA)).toEqual({ puede: true, texto: "Jugar", detalle: "Sin superar todavía" });
    expect(botonNivel(n({ superadas: 2 }), AHORA).detalle).toBe("Superado 2 de 3 esta temporada");
  });
  it("3 de 3: bloqueado hasta que se renueva la temporada", () => {
    expect(botonNivel(n({ superadas: 3, bloqueado_hasta: "2027-01-31" }), AHORA)).toEqual({ puede: false, texto: "31 ene", detalle: "Superado 3 de 3 · se renueva el 31 ene" });
  });
  it("tras un GAME OVER: cuenta atrás de la espera", () => {
    const b = botonNivel(n({ espera_hasta: new Date(AHORA + 161_000).toISOString() }), AHORA);
    expect(b).toEqual({ puede: false, texto: "2:41", detalle: "Puedes volver a intentarlo en 2:41" });
    expect(botonNivel(n({ espera_hasta: new Date(AHORA - 1000).toISOString() }), AHORA).puede).toBe(true);
  });
  it("sin las preguntas de la rotación: no se juega (P9)", () => {
    expect(botonNivel(n({ listo: false }), AHORA)).toMatchObject({ puede: false, texto: "Pronto" });
  });
});

describe("formato", () => {
  it("cuenta atrás y fechas de temporada (días de Nueva York, sin zona)", () => {
    expect(cuenta(180_000)).toBe("3:00");
    expect(cuenta(9_001)).toBe("0:10");
    expect(cuenta(-5)).toBe("0:00");
    expect(fechaCorta("2026-12-02")).toBe("2 dic");
  });
  it("errores del servidor con su mensaje", () => {
    expect(mensajeError("ERROR: espera")).toMatch(/3 minutos/);
    expect(mensajeError("sin_preguntas")).toMatch(/todavía no están listas/);
    expect(mensajeError("otra cosa")).toBe("No se ha podido. Inténtalo de nuevo.");
  });
});

describe("límite diario (2 dic)", () => {
  it("sin partidas hoy, ningún nivel se puede jugar", () => {
    expect(botonNivel(n(), AHORA, 0)).toEqual({ puede: false, texto: "Mañana", detalle: "Ya jugaste tus 3 partidas de hoy" });
    expect(botonNivel(n(), AHORA, 1).puede).toBe(true);
    expect(mensajeError("limite_diario")).toBe("Ya jugaste tus 3 partidas de hoy. Vuelve mañana.");
  });
});

describe("límite semanal (2 dic)", () => {
  it("con la carrera de la semana hecha, ningún nivel se juega hasta el lunes", () => {
    expect(botonNivel(n(), AHORA, 3, true)).toEqual({ puede: false, texto: "Lunes", detalle: "Ya completaste tu carrera de esta semana" });
    expect(mensajeError("limite_semanal")).toBe("Ya completaste tu carrera de esta semana. Vuelve el lunes.");
  });
});
