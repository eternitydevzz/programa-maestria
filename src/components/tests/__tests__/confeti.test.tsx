// Mejora 4 (1 dic): confeti solo al aprobar (8/10 o más, lo decide el servidor) y sin animación con «reducir movimiento».
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ConfetiSiAprueba, PIEZAS_CONFETI } from "../Confeti";

describe("confeti del examen", () => {
  it("aprobado: sale, decorativo para el lector de pantalla", () => {
    const html = renderToStaticMarkup(<ConfetiSiAprueba aprobado />);
    expect(html).toContain('class="confeti"');
    expect(html).toContain('aria-hidden="true"');
    expect(html.match(/<i /g)?.length).toBe(PIEZAS_CONFETI);
  });
  it("suspendido (7/10 o menos): no sale", () => {
    expect(renderToStaticMarkup(<ConfetiSiAprueba aprobado={false} />)).toBe("");
  });
  it("con «reducir movimiento» no se pinta", () => {
    const css = readFileSync("src/styles/classroom.css", "utf8");
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[^}]*\.confeti \{ display: none; \}/);
  });
});
