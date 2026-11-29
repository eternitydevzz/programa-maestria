// Popup «¡Nuevo módulo desbloqueado!» (Fase 5, 27 nov): textos, portada, el botón a su primera clase y, si se abren
// varios a la vez, un solo popup con todos. Se pinta en el servidor (en el navegador va en un portal).
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("@/lib/acciones/modulos", () => ({ celebrarModulos: vi.fn() }));
import { ModuloDesbloqueadoModal } from "../ModuloDesbloqueadoModal";

const m02 = { id: "6f1c1a52-6a4f-4c51-9d3a-2b9e1f0c7a11", titulo: "Claude Code", slug: "m02", portada: "/portadas/m02.jpg" };
const m03 = { id: "0b7e2c55-1d2f-4a8e-9c61-3f5a7d9e2b44", titulo: "Director AI", slug: "m03", portada: null };

describe("ModuloDesbloqueadoModal", () => {
  it("un módulo: etiqueta, título, portada y «Empezar módulo →» a su primera clase", () => {
    const html = renderToStaticMarkup(<ModuloDesbloqueadoModal modulos={[m02]} />);
    expect(html).toContain("Nuevo módulo");
    expect(html).toContain("¡Nuevo módulo desbloqueado!");
    expect(html).toContain("Claude Code");
    expect(html).toContain('src="/portadas/m02.jpg"');
    expect(html).toMatch(/href="\/classroom\/m02"[^>]*>Empezar módulo →/);
  });
  it("varios a la vez: un solo popup con todos", () => {
    const html = renderToStaticMarkup(<ModuloDesbloqueadoModal modulos={[m02, m03]} />);
    expect(html).toContain("¡Tienes 2 módulos nuevos!");
    expect(html).not.toContain("¡Nuevo módulo desbloqueado!");
    expect(html).toContain('href="/classroom/m02"');
    expect(html).toContain('href="/classroom/m03"');
    expect(html).toContain("Director AI");
  });
  it("se puede silenciar", () => {
    expect(renderToStaticMarkup(<ModuloDesbloqueadoModal modulos={[m02]} />)).toContain('aria-label="Silenciar sonido"');
  });
});
