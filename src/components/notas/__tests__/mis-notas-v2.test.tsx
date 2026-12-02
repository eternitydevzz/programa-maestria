// «Mis notas» v2 (maqueta A «Cuaderno», Cristian 2 dic): estructura que pide la maqueta.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/link", () => ({
  default: ({ href, children, ...resto }: { href: string; children: React.ReactNode }) => <a href={href} {...resto}>{children}</a>,
}));
vi.mock("@/lib/acciones/notas", () => ({ crearNotaLibre: vi.fn(), guardarNotaLibre: vi.fn(), borrarNotaLibre: vi.fn() }));
vi.mock("@/lib/acciones/progreso", () => ({ guardarNota: vi.fn() }));
import { MisNotas } from "../MisNotas";
import type { MiNota, NotaLibre } from "@/lib/datos/notas";

const libre: NotaLibre = { id: "11111111-1111-4111-8111-111111111111", titulo: "Ideas de clientes", texto: "Clínicas dentales\nGimnasios", actualizada: "2026-12-02T10:00:00Z" };
const deClase: MiNota = { claseId: "c4", texto: "Estoy en el nivel 2", actualizada: "2026-12-01T10:00:00Z", clase: { num: "04", titulo: "Los 7 niveles" },
  modulo: { codigo: "M02", titulo: "Claude Code", slug: "claude-code", orden: 2 } };

describe("MisNotas v2 (Cuaderno)", () => {
  const html = renderToStaticMarkup(<MisNotas notas={[deClase]} libres={[libre]} zona="Europe/Madrid" />);
  it("botón «Nueva nota», buscador y filtros Todas · Mis notas · módulo", () => {
    expect(html).toContain("+ Nueva nota");
    expect(html).toContain("Buscar en tus notas");
    expect(html).toMatch(/Todas<span>2<\/span>[\s\S]*Mis notas<span>1<\/span>[\s\S]*Claude Code<span>1<\/span>/);
  });
  it("la lista lleva primero las libres y luego las de clase por módulo", () => {
    expect(html.indexOf("Ideas de clientes")).toBeLessThan(html.indexOf("Los 7 niveles"));
    expect(html).toContain("Clase 04");
  });
  it("abre la primera nota libre en el editor, con título editable y «Borrar nota»", () => {
    expect(html).toMatch(/class="nv-ed-titulo"[^>]*value="Ideas de clientes"/);
    expect(html).toContain("Borrar nota");
  });
  it("sin notas: aviso de cuaderno vacío", () => {
    const vacio = renderToStaticMarkup(<MisNotas notas={[]} libres={[]} zona="Europe/Madrid" />);
    expect(vacio).toContain("Tu cuaderno está vacío");
  });
  it("una nota de clase abierta enlaza a su clase", () => {
    const solo = renderToStaticMarkup(<MisNotas notas={[deClase]} libres={[]} zona="Europe/Madrid" />);
    expect(solo).toContain('href="/classroom/claude-code/04"');
    expect(solo).not.toContain("Borrar nota");
  });
});
