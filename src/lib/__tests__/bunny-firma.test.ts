// Fase C · Bunny: firmas del reproductor y de la subida TUS (sin red)
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { firmaSubida, ID_VIDEO, urlEmbed, VIDA_EMBED_S, VIDA_SUBIDA_S } from "../bunny/firma";

const sha = (t: string) => createHash("sha256").update(t).digest("hex");
const VIDEO = "0b7c1f5e-8a2d-4c3b-9e6f-1a2b3c4d5e6f";

describe("urlEmbed", () => {
  it("firma SHA256(clave + videoId + expires) y caduca a los 5 minutos", () => {
    const { url, expira } = urlEmbed({ libreria: "795346", videoId: VIDEO, clave: "clave-secreta", ahoraS: 1_000 });
    expect(expira).toBe(1_000 + VIDA_EMBED_S);
    const u = new URL(url);
    expect(u.origin).toBe("https://iframe.mediadelivery.net");
    expect(u.pathname).toBe(`/embed/795346/${VIDEO}`);
    expect(u.searchParams.get("expires")).toBe(String(expira));
    expect(u.searchParams.get("token")).toBe(sha("clave-secreta" + VIDEO + expira));
  });
  it("la clave nunca aparece en la URL", () => {
    expect(urlEmbed({ libreria: "1", videoId: VIDEO, clave: "no-debe-salir", ahoraS: 5 }).url).not.toContain("no-debe-salir");
  });
});

describe("firmaSubida", () => {
  it("firma SHA256(libreria + apiKey + expira + videoId) y dura 6 h", () => {
    const { firma, expira } = firmaSubida({ libreria: "795346", apiKey: "api", videoId: VIDEO, ahoraS: 10 });
    expect(expira).toBe(10 + VIDA_SUBIDA_S);
    expect(firma).toBe(sha("795346" + "api" + expira + VIDEO));
  });
});

describe("ID_VIDEO", () => {
  it("solo acepta UUID", () => {
    expect(ID_VIDEO.test(VIDEO)).toBe(true);
    expect(ID_VIDEO.test("../../otra-cosa")).toBe(false);
    expect(ID_VIDEO.test("")).toBe(false);
  });
});
