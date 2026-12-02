// Carreras (mejora 17): la pantalla de elegir nivel (maqueta A), pintada a HTML en el servidor.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => undefined }) }));
vi.mock("@/lib/acciones/carreras", () => ({ empezarCarrera: vi.fn(), responderCarrera: vi.fn() }));
import { Carreras } from "../Carreras";
import type { EstadoCarreras, Nivel } from "@/lib/carreras/juego";

const REGLAS = { superviviente: [[5, 50], [15, 150], [30, 300]], hardcore: [[10, 200], [20, 400], [40, 800]] } as const;
const niveles: Nivel[] = (["superviviente", "hardcore"] as const).flatMap((modo) => REGLAS[modo].map(([total, puntos], i) => ({
  modo, nivel: i + 1, total, puntos, segundos: modo === "hardcore" ? 8 : 10, superadas: 0, bloqueado_hasta: null, espera_hasta: null, listo: modo === "superviviente",
})));
const estado = (o: Partial<EstadoCarreras> = {}): EstadoCarreras => ({ ahora: "2026-12-02T15:00:00Z", temporada: { numero: 1, empieza: "2026-12-02", termina: "2027-01-30" }, niveles, ...o });

describe("Carreras · elegir nivel", () => {
  const html = renderToStaticMarkup(<Carreras estado={estado()} />);
  it("los 2 modos con sus 3 niveles, preguntas y puntos de la tabla del SPEC", () => {
    expect(html).toContain("Superviviente");
    expect(html).toContain("Hardcore");
    for (const filas of Object.values(REGLAS)) for (const [total, puntos] of filas) expect(html).toContain(`${total} preguntas · +${puntos} puntos`);
    expect(html).toContain("Temporada 1 · <b>del 2 dic al 30 ene</b>");
  });
  it("niveles sin preguntas: «Pronto» y bloqueados", () => {
    expect(html.match(/disabled="">Pronto<\/button>/g)?.length).toBe(3);
    expect(html.match(/>Jugar<\/button>/g)?.length).toBe(3);
  });
  it("sin temporada abierta: aviso y nada se puede jugar", () => {
    const sin = renderToStaticMarkup(<Carreras estado={estado({ temporada: null })} />);
    expect(sin).toContain("no hay ninguna temporada abierta");
    expect(sin).not.toMatch(/<button type="button" class="cr-ir">/);
  });
});
