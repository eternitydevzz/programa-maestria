// «Solicitar acceso» igual para todos (Cristian, 1 nov): si el email ya tiene cuenta, la pantalla es la misma (la del
// código) y le llega el email 24 «Ya tienes cuenta», con el enlace para entrar y el de recuperar la contraseña.
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

describe("email 24 · Ya tienes cuenta", async () => {
  const { email24, PLANTILLAS } = await import("../correo/plantillas");
  const { EMAILS } = await import("../correo/catalogo");
  const e = email24("https://academy.codigomaestria.com", { nombre: "Ana" });

  it("lleva a /login y a /recuperar, sin código", () => {
    expect(e.asunto).toMatch(/ya tienes cuenta/i);
    expect(e.html).toContain("https://academy.codigomaestria.com/login");
    expect(e.html).toContain("https://academy.codigomaestria.com/recuperar");
    expect(e.texto).toContain("/login");
  });
  it("está en la lista de plantillas y en el catálogo del panel (obligatorio y editable)", () => {
    expect(PLANTILLAS[24]).toBe(email24);
    expect(EMAILS.find((x) => x.tipo === 24)).toMatchObject({ obligatorio: true, editable: true });
  });
});
