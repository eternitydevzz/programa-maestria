// Popup de sanción (2 dic): sale con el nombre, las cifras reales y las reglas nuevas.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("@/lib/acciones/sancion", () => ({ entenderSancion: vi.fn() }));
vi.mock("@/components/ui/Modal", () => ({ Modal: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
import { SancionModal } from "../SancionModal";

describe("SancionModal", () => {
  const html = renderToStaticMarkup(<SancionModal sancion={{ id: "x", motivo: "carreras", puntos: 4900, partidas: 83 }} nombre="Alex" />);
  it("dice a quién, cuánto y qué reglas hay ahora", () => {
    expect(html).toContain("Alex, hemos tenido que quitarte tus puntos de Carreras");
    expect(html).toContain("−4.900");
    expect(html).toContain("83");
    expect(html).toContain("1 carrera completada por semana");
    expect(html).toContain("Entendido");
  });
});
