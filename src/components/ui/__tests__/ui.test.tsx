// Componentes de src/components/ui/ (§4.5) renderizados a HTML: los que todavía no usa ninguna página
// (Biblioteca, Fase 6) se comprueban aquí; los demás se ven en la Clase, el Classroom y el popup.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Aviso } from "../Aviso";
import { BarraProgreso } from "../BarraProgreso";
import { Boton } from "../Boton";
import { coincide } from "../BuscadorSeccion";
import { Candado } from "../Candado";
import { Ficha } from "../Ficha";
import { IrDirectoA } from "../IrDirectoA";
import { ListaRecogida } from "../ListaRecogida";
import { Modal } from "../Modal";
import { PlacaLogo } from "../PlacaLogo";
import { TarjetaCTA } from "../TarjetaCTA";
import { TituloSeccion } from "../TituloSeccion";
import { UsosTarjetas } from "../UsosTarjetas";

const html = (n: React.ReactElement) => renderToStaticMarkup(n);

describe("componentes de ui", () => {
  it("Boton: principal, secundario y blanco; con href es un enlace", () => {
    expect(html(<Boton>Ir</Boton>)).toBe('<button type="button" class="btn">Ir</button>');
    expect(html(<Boton variante="blanco">Ir</Boton>)).toContain('class="btn-blanco"');
    expect(html(<Boton variante="secundario" href="/planes">Ir</Boton>)).toMatch(/^<a class="btn-sec" href="\/planes">/);
  });
  it("BarraProgreso: limita de 0 a 100 y lo dice a los lectores de pantalla", () => {
    expect(html(<BarraProgreso valor={140} />)).toContain('aria-valuenow="100"');
    expect(html(<BarraProgreso valor={-5} />)).toContain("width:0%");
  });
  it("Candado: el de plan lleva el texto pequeño; el de tiempo, no", () => {
    expect(html(<Candado motivo="plan" />)).toContain("Incluido en el programa completo");
    expect(html(<Candado motivo="tiempo" />)).not.toContain("Incluido");
  });
  it("BuscadorSeccion: busca sin acentos ni mayúsculas", () => {
    expect(coincide("M13 Creación de Apps con IA", "creacion")).toBe(true);
    expect(coincide("Gestión de clientes", "  ")).toBe(true);
    expect(coincide("Director AI", "ventas")).toBe(false);
  });
  it("ListaRecogida: enseña los primeros n y «Ver todos (N)»; buscando, todos", () => {
    const items = Array.from({ length: 7 }, (_, i) => <span key={i}>x{i}</span>);
    const recogida = html(<ListaRecogida n={4}>{items}</ListaRecogida>);
    expect(recogida.match(/<span>/g)).toHaveLength(4);
    expect(recogida).toContain("Ver todos (7) ↓");
    const buscando = html(<ListaRecogida n={4} buscando>{items}</ListaRecogida>);
    expect(buscando.match(/<span>/g)).toHaveLength(7);
    expect(buscando).not.toContain("Ver todos");
  });
  it("Ficha y UsosTarjetas: no salen vacías; con datos, cada fila y cada color", () => {
    expect(html(<Ficha filas={[]} />)).toBe("");
    expect(html(<Ficha titulo="n8n" filas={[{ nombre: "Precio", valor: "Gratis" }]} />)).toMatch(/<dt>.*Precio<\/dt><dd>Gratis<\/dd>/);
    expect(html(<UsosTarjetas usos={[]} />)).toBe("");
    expect(html(<UsosTarjetas usos={[{ color: "verde", etiqueta: "Ventas", titulo: "Cerrar", texto: "Más citas" }]} />)).toContain('class="g-uso uso-verde"');
  });
  it("Aviso, TarjetaCTA, PlacaLogo, TituloSeccion e IrDirectoA", () => {
    expect(html(<Aviso>no pegues claves</Aviso>)).toContain("<b>Ojo:</b> no pegues claves");
    expect(html(<TarjetaCTA titulo="¿Hablamos?" texto="Agenda"><Boton variante="blanco">Agendar mi llamada →</Boton></TarjetaCTA>)).toContain('class="cta-card"');
    expect(html(<PlacaLogo logo={{ nombre: "Make", letra: "M", color: "#6d00cc" }} />)).toContain('<b style="color:#6d00cc">M</b>');
    expect(html(<TituloSeccion mono="01 · Guías" titulo="Empieza aquí" verTodos={{ href: "/x" }} />)).toContain("Ver todos →");
    expect(html(<IrDirectoA atajos={[]} />)).toBe("");
    expect(html(<IrDirectoA atajos={[{ id: "ficha", etq: "Ficha" }]} />)).toContain('href="#ficha"');
  });
  it("Modal: cerrado no pinta nada; abierto es un diálogo con su botón de cerrar", () => {
    expect(html(<Modal abierto={false} onCerrar={() => {}}>x</Modal>)).toBe("");
    const abierto = html(<Modal abierto onCerrar={() => {}} etiquetadoPor="t">x</Modal>);
    expect(abierto).toContain('role="dialog"');
    expect(abierto).toContain('aria-label="Cerrar"');
  });
});
