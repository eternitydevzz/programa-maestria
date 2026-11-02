// Mini reproductor (Cristian, 1 nov): un solo vídeo en toda la app; al salir de la clase mientras suena, sigue en pequeño
// abajo a la derecha. Se habla con el iframe de Bunny por player.js (pjs-implementation.js de Bunny).
import { describe, expect, it } from "vitest";
import { alSalirDeLaClase, leerEventoPlayerjs, mensajePlayerjs } from "../video/reproductor";

describe("mensajePlayerjs", () => {
  it("es el JSON de player.js con método, valor y oyente", () => {
    expect(JSON.parse(mensajePlayerjs("addEventListener", "play", "cm"))).toEqual({ context: "player.js", version: "0.0.11", method: "addEventListener", value: "play", listener: "cm" });
    expect(JSON.parse(mensajePlayerjs("pause"))).toEqual({ context: "player.js", version: "0.0.11", method: "pause" });
  });
});

describe("leerEventoPlayerjs", () => {
  const BUNNY = "https://iframe.mediadelivery.net";
  it("lee los eventos de Bunny (texto u objeto)", () => {
    expect(leerEventoPlayerjs(JSON.stringify({ context: "player.js", event: "play" }), BUNNY)).toEqual({ evento: "play", valor: undefined });
    expect(leerEventoPlayerjs({ context: "player.js", event: "timeupdate", value: { seconds: 3 } }, "https://player.mediadelivery.net")).toEqual({ evento: "timeupdate", valor: { seconds: 3 } });
  });
  it("ignora mensajes de otro origen, de otro protocolo o mal formados", () => {
    expect(leerEventoPlayerjs(JSON.stringify({ context: "player.js", event: "play" }), "https://malo.example")).toBeNull();
    expect(leerEventoPlayerjs(JSON.stringify({ context: "otro", event: "play" }), BUNNY)).toBeNull();
    expect(leerEventoPlayerjs("no es json", BUNNY)).toBeNull();
    expect(leerEventoPlayerjs({ context: "player.js" }, BUNNY)).toBeNull();
  });
});

// Bunny contesta a «getPaused» pero no avisa solo de «play» (probado en Chrome real, 1 nov): al salir se le pregunta
describe("alSalirDeLaClase", () => {
  it("sonando (getPaused = false) → mini; en pausa → se cierra", () => {
    expect(alSalirDeLaClase(false)).toBe("mini");
    expect(alSalirDeLaClase(true)).toBe("cerrado");
  });
  it("si Bunny no contesta, mini (el alumno lo cierra con ✕)", () => {
    expect(alSalirDeLaClase(null)).toBe("mini");
  });
});
