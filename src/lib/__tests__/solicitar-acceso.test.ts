// Mejora 6 (1 dic): tras un primer error (WhatsApp sin prefijo), el reintento con la misma hora de apertura «t» llega a
// la pantalla del código. Antes React vaciaba «t» y el reintento salía como robot. Los bots siguen fuera.
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "1.2.3.4" }) }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/supabase/servidor", () => ({ clienteServidor: async () => ({}) }));
const encolarEmail = vi.fn(async () => undefined);
vi.mock("@/lib/correo/enviar", () => ({ encolarEmail }));
vi.mock("@/lib/entorno", () => ({ entorno: () => ({ CODIGO_SECRETO: "secreto-de-prueba-solo-para-tests" }) }));
const insertadas: unknown[] = [];
// Cadena mínima de Supabase: nadie tiene cuenta ni solicitud abierta; el insert devuelve un id
const cadena = (): Record<string, unknown> => {
  const c: Record<string, unknown> = {};
  for (const m of ["select", "eq", "in", "update"]) c[m] = () => c;
  c.insert = (fila: unknown) => { insertadas.push(fila); return c; };
  c.maybeSingle = async () => ({ data: null });
  c.single = async () => ({ data: { id: "6b9c86e7-e389-4ad6-b8e8-f60871d5c910" } });
  c.then = (ok: (v: unknown) => void) => ok({ data: null });
  return c;
};
vi.mock("@/lib/supabase/admin", () => ({ clienteAdmin: () => ({ rpc: async () => ({ data: true }), from: () => cadena() }) }));

const { solicitarAcceso } = await import("@/lib/acciones/acceso");
const { pareceBot } = await import("@/lib/validacion");

const form = (campos: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) f.set(k, v);
  return f;
};

describe("solicitar acceso: reintento tras un error", () => {
  beforeEach(() => { insertadas.length = 0; encolarEmail.mockClear(); });

  it("WhatsApp sin prefijo → error del WhatsApp; corregido y reenviado con la misma «t» → pantalla del código", async () => {
    const t = String(Date.now() - 20_000);
    const base = { t, web: "", nombre: "Ana Prueba", email: "ana+prueba@test.dev" };
    const primero = await solicitarAcceso(null, form({ ...base, whatsapp: "600000000" }));
    expect(primero).toMatchObject({ ok: false, error: { codigo: "datos" } });
    if (!primero.ok) expect(primero.error.mensaje).toMatch(/prefijo del país/);

    const segundo = await solicitarAcceso(null, form({ ...base, whatsapp: "+34 600 000 000" }));
    expect(segundo).toMatchObject({ ok: true, datos: { email: "ana+prueba@test.dev" } });
    expect(insertadas).toHaveLength(1);
    expect(encolarEmail).toHaveBeenCalledTimes(1);
  });

  it("sin «t» (lo que dejaba React al vaciar el formulario) es robot, con mensaje que no engaña", async () => {
    const r = await solicitarAcceso(null, form({ t: "", web: "", nombre: "Ana Prueba", email: "ana@test.dev", whatsapp: "" }));
    expect(r).toMatchObject({ ok: false, error: { codigo: "bot" } });
    if (!r.ok) expect(r.error.mensaje).not.toMatch(/Espera unos segundos/);
  });
});

describe("pareceBot", () => {
  const ahora = 1_000_000_000;
  it("un reintento con la hora de apertura original es humano", () => {
    expect(pareceBot("", ahora - 60_000, ahora)).toBe(false);
  });
  it("menos de 3 s o el campo trampa «web» relleno siguen rechazados", () => {
    expect(pareceBot("", ahora - 2_999, ahora)).toBe(true);
    expect(pareceBot("https://spam.example", ahora - 60_000, ahora)).toBe(true);
  });
  it("una página abierta hace más de 24 h es robot", () => {
    expect(pareceBot("", ahora - 1000 * 60 * 60 * 24 - 1, ahora)).toBe(true);
  });
});
