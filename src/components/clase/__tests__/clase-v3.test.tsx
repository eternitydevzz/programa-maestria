// Pantalla de clase v3 (Fase 6, 28 nov; Jose eligió la maqueta B «Estudio»: Frontend/maquetas/clase-v3b.html).
// Lo que se comprueba aquí es la estructura que pide la maqueta; lo visual se compara con capturas a 5 anchos.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/link", () => ({
  default: ({ href, children, ...resto }: { href: string; children: React.ReactNode }) => <a href={href} {...resto}>{children}</a>,
}));
import { CabeceraClase } from "../PartesClase";
import type { ModuloTarjeta } from "@/lib/datos/programa";

const m02 = { titulo: "Claude Code", slug: "m02" } as ModuloTarjeta;

describe("CabeceraClase (v3)", () => {
  const html = renderToStaticMarkup(
    <CabeceraClase m={m02} num="04" total={10} titulo="Lo más importante de la IA: los 7 niveles" grupo="Clases" duracion={14}
      activo="Saber en qué nivel estás y qué instrucciones darle a la IA en cada uno" />,
  );
  it("la ruta dice el módulo, la clase de cuántas y los minutos", () => {
    expect(html).toContain("Claude Code");
    expect(html).toContain("Clase 04 de 10");
    expect(html).toContain("14 min");
  });
  it("lo que te llevas va en su propia píldora, no como etiqueta en la ruta", () => {
    expect(html).toContain("Te llevas:");
    expect(html).toContain("Saber en qué nivel estás y qué instrucciones darle a la IA en cada uno");
    expect(html).not.toContain('class="tipo"');
  });
  it("la ruta va antes del título", () => {
    expect(html.indexOf("Clase 04 de 10")).toBeLessThan(html.indexOf("<h1"));
  });
});
