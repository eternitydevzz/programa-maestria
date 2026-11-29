// PDF del contrato (pieza 2, 27 nov): A4 vertical con el texto entero, el Anexo A y las firmas. Se genera la primera vez
// que se descarga (como los certificados) y se guarda en el bucket «contratos»; el borrador (firma: null) se puede
// descargar antes de firmar. Fuentes Inter de los certificados. Lo usa solo el servidor.
import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { Anexo } from "./anexo";
import type { TextoContrato } from "./textos";

export type FirmaPdf = { nombreFirma: string; firmadoEn: string; ip: string; sha256: string };
export type DatosPdfContrato = { texto: TextoContrato; anexo: Anexo; firma: FirmaPdf | null };

const TINTA = rgb(0.043, 0.102, 0.2);
const APAGADO = rgb(0.333, 0.4, 0.498);
const AZUL = rgb(0, 0.439, 0.973);
const ANCHO = 595, ALTO = 842, MARGEN = 56, LINEA_TEXTO = 13.5;
const EMPRESA = "AdaptWaves LLC";
const REPRESENTANTE = "Cristian Ortiz, representante autorizado";

let fuentes: Promise<{ regular: Uint8Array; negrita: Uint8Array }> | null = null;
function leerFuentes() {
  fuentes ??= Promise.all([
    readFile(join(process.cwd(), "src/lib/niveles/fuentes/Inter-Regular.ttf")),
    readFile(join(process.cwd(), "src/lib/niveles/fuentes/Inter-Bold.ttf")),
  ]).then(([regular, negrita]) => ({ regular, negrita }));
  return fuentes;
}

export const dolaresPdf = (c: number) => `USD ${(c / 100).toLocaleString("en-US", { minimumFractionDigits: c % 100 ? 2 : 0 })}`;

// Escribe párrafos con salto de línea y de página. Cada contrato es una sola instancia: guarda la página y la altura.
class Escritor {
  pagina: PDFPage;
  y = ALTO - MARGEN;
  constructor(private pdf: PDFDocument, private r: PDFFont, private b: PDFFont, private pie: string) { this.pagina = this.nueva(); }

  private nueva(): PDFPage {
    const p = this.pdf.addPage([ANCHO, ALTO]);
    p.drawRectangle({ x: 0, y: ALTO - 6, width: ANCHO, height: 6, color: AZUL });
    p.drawText(this.pie, { x: MARGEN, y: 28, size: 8, font: this.r, color: APAGADO });
    this.y = ALTO - MARGEN;
    return p;
  }

  hueco(alto: number) { if (this.y - alto < MARGEN) this.pagina = this.nueva(); }

  parrafo(texto: string, o: { tam?: number; negrita?: string; color?: typeof TINTA; antes?: number } = {}) {
    const tam = o.tam ?? 9.5, ancho = ANCHO - 2 * MARGEN;
    this.y -= o.antes ?? 6;
    // Las palabras en negrita del principio (p. ej. «3.1 Precio.») van con su fuente
    const palabras = [...(o.negrita ? o.negrita.split(" ").map((p) => ({ p, b: true })) : []), ...texto.split(/\s+/).filter(Boolean).map((p) => ({ p, b: false }))];
    let linea: typeof palabras = [];
    const anchoDe = (l: typeof palabras) => l.reduce((s, w, i) => s + (w.b ? this.b : this.r).widthOfTextAtSize((i ? " " : "") + w.p, tam), 0);
    // Una línea = un trozo por cada cambio de fuente (no palabra a palabra: así el texto se copia y se busca bien)
    const pintar = (l: typeof palabras) => {
      this.hueco(LINEA_TEXTO);
      const trozos: { t: string; b: boolean }[] = [];
      l.forEach((w, i) => {
        const t = (i ? " " : "") + w.p, ultimo = trozos[trozos.length - 1];
        if (ultimo && ultimo.b === w.b) ultimo.t += t; else trozos.push({ t, b: w.b });
      });
      let x = MARGEN;
      for (const tr of trozos) {
        const f = tr.b ? this.b : this.r;
        this.pagina.drawText(tr.t, { x, y: this.y - tam, size: tam, font: f, color: o.color ?? TINTA });
        x += f.widthOfTextAtSize(tr.t, tam);
      }
      this.y -= LINEA_TEXTO * (tam / 9.5);
    };
    for (const w of palabras) {
      if (linea.length && anchoDe([...linea, w]) > ancho) { pintar(linea); linea = []; }
      linea.push(w);
    }
    if (linea.length) pintar(linea);
  }
}

function lineasAnexo(a: Anexo, programa: string): string[] {
  const cuotas = a.cuotas.length ? a.cuotas.map((c) => `${c.fecha}: ${dolaresPdf(c.centimos)}`).join(" · ") : "A plazos acordados fuera de la plataforma (no se autorizan cargos automáticos desde aquí).";
  return [
    `Participante: ${a.participante.nombre} · ${a.participante.email} · ${a.participante.telefono} · Mayor de 18 años: ${a.participante.mayorEdad ? "sí" : "no"}`,
    `Contratante: ${a.contratante.tipo === "empresa" ? `${a.contratante.empresa} (${a.contratante.cargo ?? "representante"})` : "el participante"}`,
    `Domicilio: ${a.domicilio}`,
    `Nivel y precio: Código Maestria ${programa} — precio final con impuestos aplicables: ${dolaresPdf(a.precioTotal)}`,
    `Plazo: activación efectiva ${a.activacion} · finalización ${a.fin}`,
    `Pago: ${a.formaPago === "unico" ? "único" : "cuotas"} · ${cuotas}`,
  ];
}

export async function crearPdfContrato(d: DatosPdfContrato): Promise<Uint8Array> {
  const { regular, negrita } = await leerFuentes();
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const programa = d.texto.programa === "vip" ? "VIP" : "Grupal";
  pdf.setTitle(`Contrato Código Maestria ${programa} ${d.texto.version}`);
  pdf.setSubject(d.firma ? `Firmado por ${d.firma.nombreFirma} el ${d.firma.firmadoEn.slice(0, 10)}` : "Borrador sin firmar");
  pdf.setAuthor(EMPRESA);
  pdf.setCreator("Código Maestria");
  const [r, b] = await Promise.all([pdf.embedFont(regular, { subset: true }), pdf.embedFont(negrita, { subset: true })]);
  const e = new Escritor(pdf, r, b, `Código Maestria · ${programa} · ${d.texto.version}${d.firma ? "" : " · BORRADOR SIN FIRMAR"}`);

  e.parrafo(d.texto.titulo, { tam: 17, negrita: "", antes: 0 });
  for (const s of d.texto.secciones) {
    e.hueco(40);
    e.parrafo("", { tam: 12, negrita: `${s.num}. ${s.titulo}`, antes: 14, color: AZUL });
    for (const c of d.texto.clausulas.filter((x) => x.num.split(".")[0] === s.num)) e.parrafo(c.texto, { negrita: `${c.num} ${c.titulo}.` });
  }

  e.hueco(200);
  e.parrafo("", { tam: 12, negrita: "Anexo A — Inscripción y pago", antes: 18, color: AZUL });
  for (const l of lineasAnexo(d.anexo, programa)) e.parrafo(l);

  e.hueco(150);
  e.parrafo("", { tam: 12, negrita: "Firmas", antes: 18, color: AZUL });
  if (d.firma) {
    e.parrafo(`${d.firma.nombreFirma}, firmado electrónicamente el ${d.firma.firmadoEn.replace("T", " ").slice(0, 16)} UTC desde la IP ${d.firma.ip}.`, { negrita: "Alumno:" });
    e.parrafo(`${REPRESENTANTE}, con la misma fecha.`, { negrita: `Por ${EMPRESA}:` });
    e.parrafo(`Resumen SHA-256 del texto firmado: ${d.firma.sha256}`, { tam: 7.5, color: APAGADO });
  } else {
    e.parrafo("Borrador para leer antes de firmar. Se firma dentro de la plataforma.", { color: APAGADO });
  }
  return pdf.save();
}
