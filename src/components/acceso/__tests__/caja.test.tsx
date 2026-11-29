// Login v2 (Fase 7, 28 nov; Jose eligió la maqueta B «Cristal claro»: Frontend/maquetas/acceso-v2b.html). Solo cambia lo
// visual: la tarjeta pasa de azul noche a cristal claro y, en entrar y solicitar, lleva las pestañas «Entrar |
// Solicitar acceso». Los textos son los de siempre.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/link", () => ({
  default: ({ href, children, ...resto }: { href: string; children: React.ReactNode }) => <a href={href} {...resto}>{children}</a>,
}));
import { CajaAcceso } from "../Caja";

const pintar = (pestanas?: "entrar" | "solicitar") =>
  renderToStaticMarkup(<CajaAcceso titulo="Entra en Código Maestria" texto="Tus clases, tu nivel y tus Sistemas, donde los dejaste." pestanas={pestanas}><p>formulario</p></CajaAcceso>);

describe("CajaAcceso (login v2)", () => {
  it("en entrar: pestañas a /login (marcada) y a /solicitar-acceso", () => {
    const html = pintar("entrar");
    expect(html).toMatch(/<a href="\/login"[^>]*aria-current="page"[^>]*>Entrar<\/a>/);
    expect(html).toMatch(/<a href="\/solicitar-acceso"(?![^>]*aria-current)[^>]*>Solicitar acceso<\/a>/);
  });
  it("en solicitar: la marcada es «Solicitar acceso»", () => {
    expect(pintar("solicitar")).toMatch(/<a href="\/solicitar-acceso"[^>]*aria-current="page"[^>]*>Solicitar acceso<\/a>/);
  });
  it("sin pestañas (crear o recuperar contraseña, 404…) no las pinta", () => {
    expect(pintar()).not.toContain("login-pestanas");
  });
  it("la tarjeta ya no es la azul noche con aurora", () => {
    expect(pintar("entrar")).not.toContain("pd-aurora");
  });
  it("el título, el texto y el contenido salen igual que antes", () => {
    const html = pintar("entrar");
    expect(html).toContain("<h1>Entra en Código Maestria</h1>");
    expect(html).toContain("Tus clases, tu nivel y tus Sistemas, donde los dejaste.");
    expect(html).toContain("<p>formulario</p>");
  });
});
