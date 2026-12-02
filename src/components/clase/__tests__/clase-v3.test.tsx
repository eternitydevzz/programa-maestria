// Pantalla de clase v3 (Fase 6, 28 nov; Jose eligió la maqueta B «Estudio»: Frontend/maquetas/clase-v3b.html).
// Lo que se comprueba aquí es la estructura que pide la maqueta; lo visual se compara con capturas a 5 anchos.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/link", () => ({
  default: ({ href, children, ...resto }: { href: string; children: React.ReactNode }) => <a href={href} {...resto}>{children}</a>,
}));
vi.mock("@/lib/acciones/progreso", () => ({ guardarNota: vi.fn(), marcarClase: vi.fn(), marcarPaso: vi.fn() }));
import { CabeceraClase } from "../PartesClase";
import { VistaClase } from "../VistaClase";
import { leerContenidoSeguro } from "@/lib/clase/contenido";
import type { ClaseLista, ModuloTarjeta } from "@/lib/datos/programa";

const m02 = { titulo: "Claude Code", slug: "m02", portada: null } as unknown as ModuloTarjeta;
const clase = (num: string, hecha = false): ClaseLista => ({ id: `c${num}`, num, titulo: `Clase ${num}`, tipo: "grabada", soloCompleto: false, grupo: "Clases", hecha, candado: null, borrador: false, duracion: 10 });

describe("VistaClase (v3 · Estudio)", () => {
  const clases = [clase("01", true), clase("02"), clase("03")];
  const contenido = leerContenidoSeguro({ resumen: "En corto.", transcripcion: "Hola.", checklist: ["Paso uno"], diagrama: null,
    prompts: [{ titulo: "Prompt", texto: "Haz esto" }], tu_tarea: "Tu tarea.", rubrica: [], bunny_video_id: null });
  const html = renderToStaticMarkup(
    <VistaClase modulo={m02} clases={clases} actual={clases[1]} club={false} contenido={contenido} activo="Un activo" duracion={10}
      skills={[]} archivos={[]} relacionados={[]} pasos={[]} nota="" />,
  );
  it("el orden es reproductor → lista de clases → pestañas (en móvil la lista va justo debajo del vídeo)", () => {
    const rep = html.indexOf('class="reproductor-clase');
    const lista = html.indexOf('class="lista');
    const tabs = html.indexOf('role="tablist"');
    expect(rep).toBeGreaterThan(-1);
    expect(rep).toBeLessThan(lista);
    expect(lista).toBeLessThan(tabs);
  });
  it("las acciones van dentro de la tarjeta del reproductor (antes que la lista)", () => {
    expect(html).toMatch(/class="reproductor-clase[^"]*"[\s\S]*class="acciones[\s\S]*class="lista/);
  });
  it("las pestañas y sus paneles van en una sola tarjeta de contenido", () => {
    expect(html).toMatch(/class="contenido-clase glass"[\s\S]*role="tablist"[\s\S]*role="tabpanel"/);
    expect(html).not.toContain('class="bloque glass"');
  });
  it("«Anterior» conserva su texto para los lectores de pantalla", () => {
    expect(html).toMatch(/href="\/classroom\/m02\/01"[\s\S]*?Anterior/);
  });
});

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
  it("los minutos van pegados a «Clase 04 de 10» (en móvil «· 14 min» saltaba solo de línea)", () => {
    expect(html).toMatch(/<b>Clase 04 de 10<span class="ruta-min"> · 14 min<\/span><\/b>/);
  });
  it("la ruta va antes del título", () => {
    expect(html.indexOf("Clase 04 de 10")).toBeLessThan(html.indexOf("<h1"));
  });
});

// Clase v4 «Aula» (Cristian, 2 dic: maquetas/clase-v4a.html)
describe("VistaClase (v4 · Aula)", () => {
  const clases = [clase("01", true), clase("02"), clase("03")];
  const contenido = leerContenidoSeguro({ resumen: "En corto.", transcripcion: null, checklist: [], diagrama: null, prompts: [], tu_tarea: null, rubrica: [], bunny_video_id: null });
  const html = renderToStaticMarkup(
    <VistaClase cabecera={<CabeceraClase m={m02} num="02" total={3} titulo="Título de la clase" />} modulo={m02} clases={clases} actual={clases[1]} club={false}
      contenido={contenido} activo={null} duracion={10} skills={[]} archivos={[]} relacionados={[]} pasos={[]} nota="" />,
  );
  it("la cabecera (ruta y título) va dentro de la tarjeta del vídeo, no sobre la bandera", () => {
    expect(html).toMatch(/class="reproductor-clase[^"]*"[^>]*><section class="titulo-clase[\s\S]*<h1>Título de la clase<\/h1>[\s\S]*class="video/);
  });
  it("hay botón «Ver las clases» y la hoja con la lista (para menos de 1.200 px)", () => {
    expect(html).toContain("Clase 02 de 03");
    expect(html).toContain("Ver las clases");
    expect(html).toMatch(/<dialog class="hoja-clases"[\s\S]*href="\/classroom\/m02\/03"[\s\S]*<\/dialog>/);
  });
  it("la barra de móvil lleva anterior, «Completar» y siguiente", () => {
    expect(html).toMatch(/class="barra-movil"[\s\S]*href="\/classroom\/m02\/01"[\s\S]*Completar[\s\S]*href="\/classroom\/m02\/03"/);
  });
});
