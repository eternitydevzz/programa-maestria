// Qué sale arriba de la clase (Cristian, 6 nov: «Archivo pendiente de subir» engañaba en una clase de tipo recurso)
import { describe, expect, it } from "vitest";
import { cajaDeClase } from "../clase/caja";

describe("cajaDeClase", () => {
  it("con vídeo, el reproductor, sea del tipo que sea", () => {
    expect(cajaDeClase("grabada", "abc-123")).toBe("video");
    expect(cajaDeClase("recurso", "abc-123")).toBe("video");
  });
  it("una grabada sin vídeo enseña «Vídeo pendiente de subir»", () => {
    expect(cajaDeClase("grabada", null)).toBe("pendiente");
    expect(cajaDeClase("en_vivo", undefined)).toBe("pendiente");
  });
  it("un recurso sin vídeo no enseña recuadro (sus archivos tienen su pestaña)", () => {
    expect(cajaDeClase("recurso", null)).toBe("nada");
  });
});
