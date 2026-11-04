// Pruebas de la Fase 2 sin base de datos: contenido de la clase, huecos, «Copiar para Claude» y el diagrama.
import { describe, expect, it } from "vitest";
import { leerContenidoSeguro, nivelesDiagrama, partirHuecos, textoParaClaude } from "../clase/contenido";

describe("contenido de la clase", () => {
  it("un bloque mal formado no rompe la página: ese bloque queda vacío", () => {
    const c = leerContenidoSeguro({ resumen: "R", transcripcion: null, checklist: "no es lista", diagrama: { nodos: [] }, prompts: [{ titulo: "T", texto: "X" }], tu_tarea: null, rubrica: [], bunny_video_id: null });
    expect(c?.checklist).toEqual([]);
    expect(c?.diagrama).toBeNull();
    expect(c?.prompts).toHaveLength(1);
  });
  it("sin fila (clase cerrada o sin contenido) devuelve null", () => {
    expect(leerContenidoSeguro(null)).toBeNull();
  });
});

describe("huecos de los prompts", () => {
  it("marca [ASÍ] como hueco y deja el resto como texto", () => {
    expect(partirHuecos("Para [TU NICHO] en [CIUDAD].")).toEqual([
      { texto: "Para ", hueco: false }, { texto: "[TU NICHO]", hueco: true }, { texto: " en ", hueco: false }, { texto: "[CIUDAD]", hueco: true }, { texto: ".", hueco: false },
    ]);
    expect(partirHuecos("sin huecos")).toEqual([{ texto: "sin huecos", hueco: false }]);
  });
});

describe("Copiar para Claude", () => {
  it("junta resumen, pasos, prompts y transcripción en ese orden y omite lo vacío", () => {
    const t = textoParaClaude({ modulo: "M13", clase: "Clase 01", resumen: "Resumen", transcripcion: "Texto", checklist: ["Uno", "Dos"], prompts: [{ titulo: "P", texto: "Haz [X]" }] });
    expect(t.indexOf("## Resumen")).toBeLessThan(t.indexOf("## Pasos"));
    expect(t.indexOf("## Pasos")).toBeLessThan(t.indexOf("## Prompts"));
    expect(t.indexOf("## Prompts")).toBeLessThan(t.indexOf("## Transcripción"));
    expect(t).toContain("1. Uno\n2. Dos");
    expect(textoParaClaude({ modulo: "M1", clase: "C", resumen: null, transcripcion: null, checklist: [], prompts: [] })).not.toContain("##");
  });
});

describe("diagrama", () => {
  it("ordena los nodos por niveles siguiendo las flechas", () => {
    const d = { nodos: [{ id: "c", titulo: "C" }, { id: "a", titulo: "A" }, { id: "b", titulo: "B" }], flechas: [{ de: "a", a: "b" }, { de: "b", a: "c" }] };
    expect(nivelesDiagrama(d)).toEqual([["a"], ["b"], ["c"]]);
  });
  it("un ciclo no cuelga la página", () => {
    const d = { nodos: [{ id: "a", titulo: "A" }, { id: "b", titulo: "B" }], flechas: [{ de: "a", a: "b" }, { de: "b", a: "a" }] };
    expect(nivelesDiagrama(d).flat().sort()).toEqual(["a", "b"]);
  });
});

describe("foto de perfil", () => {
  it("reconoce JPG, PNG y WebP por su contenido, no por el nombre", async () => {
    const { tipoImagen } = await import("../fotos");
    expect(tipoImagen(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("jpg");
    expect(tipoImagen(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("png");
    expect(tipoImagen(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 "))).toBe("webp");
    expect(tipoImagen(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(tipoImagen(new TextEncoder().encode("GIF89a"))).toBeNull();
  });
  it("vuelve a codificar a webp 512×512 y rechaza lo que no es imagen o pasa de 5 MB", async () => {
    const sharp = (await import("sharp")).default;
    const { prepararFoto, FOTO_MAX_BYTES } = await import("../fotos");
    const png = await sharp({ create: { width: 900, height: 600, channels: 3, background: "#0070f8" } }).png().toBuffer();
    const r = await prepararFoto(new Uint8Array(png));
    expect(r.ok).toBe(true);
    if (r.ok) {
      const m = await sharp(r.webp).metadata();
      expect([m.format, m.width, m.height]).toEqual(["webp", 512, 512]);
    }
    expect((await prepararFoto(new TextEncoder().encode("<?php system($_GET[1]);"))).ok).toBe(false);
    expect((await prepararFoto(new Uint8Array(FOTO_MAX_BYTES + 1))).ok).toBe(false);
    // cabecera de JPG pero contenido roto: sharp falla y se rechaza sin romper nada
    expect((await prepararFoto(new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0x01]))).ok).toBe(false);
  });
  it("imagen de la Comunidad (4 nov): webp de 1600 px como mucho, sin recortar ni agrandar; rechaza lo que no es imagen", async () => {
    const sharp = (await import("sharp")).default;
    const { prepararImagen, FOTO_MAX_BYTES } = await import("../fotos");
    const grande = await sharp({ create: { width: 3200, height: 1800, channels: 3, background: "#12a37f" } }).jpeg().toBuffer();
    const r = await prepararImagen(new Uint8Array(grande));
    expect(r.ok).toBe(true);
    if (r.ok) {
      const m = await sharp(r.webp).metadata();
      expect([m.format, m.width, m.height]).toEqual(["webp", 1600, 900]);
    }
    const chica = await sharp({ create: { width: 300, height: 200, channels: 3, background: "#fff" } }).png().toBuffer();
    const r2 = await prepararImagen(new Uint8Array(chica));
    if (r2.ok) expect((await sharp(r2.webp).metadata()).width).toBe(300);
    expect((await prepararImagen(new TextEncoder().encode("<svg onload=alert(1)>"))).ok).toBe(false);
    expect((await prepararImagen(new Uint8Array(FOTO_MAX_BYTES + 1))).ok).toBe(false);
  });
});

describe("foto obligatoria al entrar (Cristian, 4 nov)", () => {
  it("solo cuenta la foto de su propia carpeta", async () => {
    const { tieneFoto } = await import("../foto-obligatoria");
    const id = "11111111-1111-4111-8111-111111111111";
    expect(tieneFoto({ id, foto_url: `${id}/abc.webp` })).toBe(true);
    expect(tieneFoto({ id, foto_url: null })).toBe(false);
    expect(tieneFoto({ id, foto_url: "" })).toBe(false);
    expect(tieneFoto({ id, foto_url: "22222222-2222-4222-8222-222222222222/otra.webp" })).toBe(false);
  });
});

describe("enlaces de entregables", () => {
  it("solo acepta https:// con dominio", async () => {
    const { enlaceHttps } = await import("../validacion");
    expect(enlaceHttps.safeParse(" https://docs.google.com/d/1 ").success).toBe(true);
    for (const malo of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", "http://web.com", "data:text/html,<b>x</b>", "https://localhost", "web.com", ""]) {
      expect(enlaceHttps.safeParse(malo).success, malo).toBe(false);
    }
  });
});
