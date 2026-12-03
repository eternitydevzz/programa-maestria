// Fallo 2 (Cristian, 3 dic): pasar un alumno al equipo desde su ficha conserva su plan; al quitarlo del equipo vuelve a
// ser alumno activo con ese plan. Quien no tenía plan (invitado de fuera) sigue quedando de baja y bloqueado.
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/correo/enviar", () => ({ encolarEmail: vi.fn() }));
vi.mock("@/lib/entorno", () => ({ entorno: () => ({ SITE_URL: "https://x.test" }) }));
const YO = "11111111-1111-4111-8111-111111111111";
const OTRO = "22222222-2222-4222-8222-222222222222";
vi.mock("@/lib/dal", () => ({ perfilParaAccion: async () => ({ id: YO, rol: "admin" }) }));

let perfil: Record<string, unknown> | null = null;
const updates: unknown[] = [];
const bans: unknown[] = [];
const cadena = (): Record<string, unknown> => {
  const c: Record<string, unknown> = {};
  for (const m of ["select", "eq", "neq", "insert"]) c[m] = () => c;
  c.update = (fila: unknown) => { updates.push(fila); return c; };
  c.maybeSingle = async () => ({ data: perfil });
  c.then = (ok: (v: unknown) => void) => ok({ error: null, count: 2 });
  return c;
};
vi.mock("@/lib/supabase/admin", () => ({
  clienteAdmin: () => ({ from: () => cadena(), auth: { admin: { updateUserById: async (_: string, x: unknown) => { bans.push(x); return { error: null }; } } } }),
}));

const { pasarAlumnoAlEquipo, quitarEquipo } = await import("@/lib/acciones/equipo");

describe("equipo: rol desde la ficha del alumno", () => {
  beforeEach(() => { updates.length = 0; bans.length = 0; });

  it("pasar al equipo cambia el rol y NO toca el plan", async () => {
    perfil = { id: OTRO, rol: "alumno", plan: "completo", estado: "activo" };
    expect(await pasarAlumnoAlEquipo(OTRO, "editor")).toMatchObject({ ok: true });
    expect(updates[0]).toEqual({ rol: "editor", estado: "activo" });
  });

  it("rol inventado o alguien que ya es del equipo → no hace nada", async () => {
    expect(await pasarAlumnoAlEquipo(OTRO, "superadmin")).toMatchObject({ ok: false });
    perfil = { id: OTRO, rol: "editor", plan: null, estado: "activo" };
    expect(await pasarAlumnoAlEquipo(OTRO, "admin")).toMatchObject({ ok: false });
    expect(updates).toHaveLength(0);
  });

  it("quitar a quien tiene plan → vuelve a alumno activo, sin bloquear", async () => {
    perfil = { rol: "editor", plan: "completo", estado: "activo" };
    expect(await quitarEquipo(OTRO)).toMatchObject({ ok: true });
    expect(updates[0]).toEqual({ rol: "alumno", estado: "activo" });
    expect(bans).toHaveLength(0);
  });

  it("quitar a quien no tiene plan → de baja y bloqueado, como antes", async () => {
    perfil = { rol: "revisor", plan: null, estado: "activo" };
    expect(await quitarEquipo(OTRO)).toMatchObject({ ok: true });
    expect(updates[0]).toEqual({ rol: "alumno", plan: "membresia", estado: "baja" });
    expect(bans).toEqual([{ ban_duration: "876000h" }]);
  });
});
