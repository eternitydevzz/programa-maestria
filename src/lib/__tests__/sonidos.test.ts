// Sonidos del test (Cristian, 3 nov): sin navegador ni audio no fallan, y el silencio se guarda como en la Biblioteca
import { afterEach, describe, expect, it, vi } from "vitest";
import { alternarSilencio, estaSilenciado, sonido } from "../sonidos";

describe("sonidos", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("sin navegador ni audio, ningún sonido lanza", () => {
    for (const s of Object.values(sonido)) expect(() => s()).not.toThrow();
  });
  it("silenciar y volver a activar se guarda en cm-sonido (off / on)", () => {
    const guardado = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => void guardado.set(k, v) });
    expect(estaSilenciado()).toBe(false);
    expect(alternarSilencio()).toBe(true);
    expect(guardado.get("cm-sonido")).toBe("off");
    expect(estaSilenciado()).toBe(true);
    expect(alternarSilencio()).toBe(false);
    expect(guardado.get("cm-sonido")).toBe("on");
  });
});
