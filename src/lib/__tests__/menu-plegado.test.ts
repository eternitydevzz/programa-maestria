// «Tu avance» roto con el menú plegado (28 nov): la preferencia vive en localStorage, el servidor pintaba el menú abierto
// y se encogía con animación al cargar (217 → 72 px en ~300 ms), estrujando la tarjeta. Ahora un script en el <head>
// marca <html class="menu-plegado"> antes de pintar, como el tema (SCRIPT_TEMA).
import { describe, expect, it } from "vitest";
import { marcarMenuPlegado, SCRIPT_MENU } from "@/lib/menu-plegado";

function documento() {
  const clases = new Set<string>();
  return { clases, documentElement: { classList: { add: (c: string) => clases.add(c), remove: (c: string) => clases.delete(c), toggle: (c: string, si: boolean) => (si ? clases.add(c) : clases.delete(c)) } } };
}
const ejecutar = (ls: { getItem: (k: string) => string | null }, doc: ReturnType<typeof documento>) =>
  new Function("localStorage", "document", SCRIPT_MENU)(ls, doc);

describe("SCRIPT_MENU (antes de pintar)", () => {
  it("con el menú plegado guardado, marca el <html>", () => {
    const doc = documento();
    ejecutar({ getItem: (k) => (k === "cm-menu" ? "plegado" : null) }, doc);
    expect(doc.clases.has("menu-plegado")).toBe(true);
  });
  it("abierto o sin preferencia, no marca nada", () => {
    const doc = documento();
    ejecutar({ getItem: () => "abierto" }, doc);
    ejecutar({ getItem: () => null }, doc);
    expect(doc.clases.has("menu-plegado")).toBe(false);
  });
  it("sin almacenamiento (navegación privada) no rompe la página", () => {
    const doc = documento();
    expect(() => ejecutar({ getItem: () => { throw new Error("bloqueado"); } }, doc)).not.toThrow();
    expect(doc.clases.has("menu-plegado")).toBe(false);
  });
});

describe("marcarMenuPlegado (al pulsar el botón)", () => {
  it("pone y quita la clase del <html>", () => {
    const doc = documento();
    marcarMenuPlegado(true, doc as unknown as Document);
    expect(doc.clases.has("menu-plegado")).toBe(true);
    marcarMenuPlegado(false, doc as unknown as Document);
    expect(doc.clases.has("menu-plegado")).toBe(false);
  });
});
