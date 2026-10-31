// Fase C · logo de los emails (1 nov): mientras academy está protegida, Gmail no puede descargar academy…/marca/logo.png.
// Con SUPABASE_URL el logo sale del bucket público «marca»; sin ella (tests sin entorno), del sitio como antes.
import { afterEach, describe, expect, it, vi } from "vitest";
import { componer } from "../correo/plantillas";

vi.mock("server-only", () => ({}));
afterEach(() => vi.unstubAllEnvs());

describe("logo de los emails", () => {
  it("con SUPABASE_URL usa el bucket público marca", () => {
    vi.stubEnv("SUPABASE_URL", "https://abc.supabase.co");
    const html = componer(13, "https://academy.test", { nombre: "Ana" }, null).html;
    expect(html).toContain('src="https://abc.supabase.co/storage/v1/object/public/marca/logo.png"');
    expect(html).not.toContain("https://academy.test/marca/logo.png");
  });
  it("sin SUPABASE_URL usa el del sitio", () => {
    vi.stubEnv("SUPABASE_URL", "");
    expect(componer(13, "https://academy.test", { nombre: "Ana" }, null).html).toContain('src="https://academy.test/marca/logo.png"');
  });
});
