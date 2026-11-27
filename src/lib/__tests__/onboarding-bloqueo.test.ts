// Sin datos o sin contrato firmado no hay contenido tampoco por URL directa (pieza 2, 27 nov; Foco 2 del plan):
// la API del vídeo, la de archivos y la de recursos responden 403 antes de mirar nada más.
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const estado = { bloqueado: true };
const yo = { id: "a1", rol: "alumno", plan: "completo", estado: "activo", acceso_hasta: null };
vi.mock("@/lib/dal", () => ({ usuarioActual: async () => yo, tieneAcceso: () => true }));
vi.mock("@/lib/datos/onboarding", () => ({ bloqueadoPorOnboarding: async () => estado.bloqueado }));
const consulta = vi.fn();
vi.mock("@/lib/supabase/servidor", () => ({ clienteServidor: async () => { consulta(); throw new Error("no debería consultar"); } }));
vi.mock("@/lib/supabase/admin", () => ({ clienteAdmin: () => { throw new Error("no debería consultar"); } }));
vi.mock("@/lib/bunny/cliente", () => ({ embedFirmado: () => null }));

const video = await import("@/app/api/video/[clase]/route");
const archivos = await import("@/app/api/archivos/[id]/route");
const recursos = await import("@/app/api/recursos/[slug]/route");
const UUID = "6b9c86e7-e389-4ad6-b8e8-f60871d5c910";
const ctx = <T extends object>(p: T) => ({ params: Promise.resolve(p) }) as never;

describe("bloqueo por onboarding en la API", () => {
  beforeEach(() => { estado.bloqueado = true; consulta.mockClear(); });
  it("vídeo: 403 «Firma tu contrato para ver las clases.»", async () => {
    const r = await video.GET(new Request("http://x"), ctx({ clase: UUID }));
    expect(r.status).toBe(403);
    expect(await r.json()).toEqual({ ok: false, mensaje: "Firma tu contrato para ver las clases." });
    expect(consulta).not.toHaveBeenCalled();
  });
  it("archivos y recursos: 403", async () => {
    expect((await archivos.GET(new Request("http://x"), ctx({ id: UUID }))).status).toBe(403);
    expect((await recursos.GET(new Request("http://x"), ctx({ slug: "guia-ventas" }))).status).toBe(403);
    expect(consulta).not.toHaveBeenCalled();
  });
});
