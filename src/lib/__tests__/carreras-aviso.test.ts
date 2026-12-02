// Aviso del día 50 de Carreras (mejora 17): sale a los admins activos el día 50, una vez por temporada.
import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const insertadas: unknown[] = [];
let temporada: object | null = null, siguiente = 0, ya: { alumno_id: string }[] = [];
const cadena = (tabla: string) => {
  const c: Record<string, unknown> = {};
  for (const m of ["select", "lte", "gte", "order", "limit", "eq"]) c[m] = () => c;
  c.maybeSingle = async () => ({ data: temporada, error: null });
  c.insert = async (filas: unknown[]) => { insertadas.push(...filas); return { error: null }; };
  c.then = (ok: (v: unknown) => void) => ok(tabla === "perfiles" ? { data: [{ id: "admin-1" }, { id: "admin-2" }] }
    : tabla === "notificaciones" ? { data: ya } : { count: siguiente });
  return c;
};
vi.mock("@/lib/supabase/admin", () => ({ clienteAdmin: () => ({ from: (t: string) => cadena(t) }) }));
const { avisoPreguntasCarreras, diaDeTemporada, TIPO_AVISO } = await import("@/lib/carreras/aviso");

const T1 = { numero: 1, empieza: "2026-12-02", termina: "2027-01-30" };
const DIA_50 = new Date("2027-01-20T15:00:00Z");   // 20 ene en Nueva York = día 50

describe("aviso del día 50", () => {
  beforeEach(() => { insertadas.length = 0; temporada = T1; siguiente = 0; ya = []; });
  it("cuenta los días de la temporada desde 1", () => {
    expect(diaDeTemporada("2026-12-02", "2026-12-02")).toBe(1);
    expect(diaDeTemporada("2026-12-02", "2027-01-20")).toBe(50);
    expect(diaDeTemporada("2026-12-02", "2027-01-30")).toBe(60);
  });
  it("el día 50 avisa a cada admin activo, con enlace a Carreras", async () => {
    expect(await avisoPreguntasCarreras(DIA_50)).toEqual({ avisados: 2 });
    expect(insertadas).toEqual([expect.objectContaining({ alumno_id: "admin-1", tipo: TIPO_AVISO, enlace: "/carreras" }), expect.objectContaining({ alumno_id: "admin-2" })]);
    expect((insertadas[0] as { texto: string }).texto).toMatch(/360 preguntas de la temporada 2/);
  });
  it("otro día, sin temporada, con la siguiente ya cargada o ya avisado: nada", async () => {
    expect(await avisoPreguntasCarreras(new Date("2027-01-19T15:00:00Z"))).toEqual({ avisados: 0 });
    temporada = null; expect(await avisoPreguntasCarreras(DIA_50)).toEqual({ avisados: 0 });
    temporada = T1; siguiente = 1; expect(await avisoPreguntasCarreras(DIA_50)).toEqual({ avisados: 0 });
    siguiente = 0; ya = [{ alumno_id: "admin-1" }, { alumno_id: "admin-2" }]; expect(await avisoPreguntasCarreras(DIA_50)).toEqual({ avisados: 0 });
    expect(insertadas).toHaveLength(0);
  });
});
