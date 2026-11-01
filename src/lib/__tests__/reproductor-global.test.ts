// Mini reproductor (Cristian, 1 nov): un solo vídeo en toda la app; al salir de la clase mientras suena, sigue en pequeño
// abajo a la derecha. Se habla con el iframe de Bunny por player.js (pjs-implementation.js de Bunny).
import { describe, expect, it } from "vitest";
import { dondeSeVe, leerEventoPlayerjs, mensajePlayerjs } from "../video/reproductor";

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

describe("dondeSeVe", () => {
  it("con su clase en pantalla, en la clase (suene o no)", () => {
    expect(dondeSeVe({ hayVideo: true, enSuClase: true, sonando: false })).toBe("clase");
    expect(dondeSeVe({ hayVideo: true, enSuClase: true, sonando: true })).toBe("clase");
  });
  it("fuera de la clase: en mini si suena; si está en pausa, se cierra", () => {
    expect(dondeSeVe({ hayVideo: true, enSuClase: false, sonando: true })).toBe("mini");
    expect(dondeSeVe({ hayVideo: true, enSuClase: false, sonando: false })).toBe("cerrado");
  });
  it("sin vídeo, cerrado", () => {
    expect(dondeSeVe({ hayVideo: false, enSuClase: false, sonando: true })).toBe("cerrado");
  });
});
