// PDF del certificado de un nivel (técnico §8.11): A4 apaisado con la marca (Inter, colores de §4.1, logo e insignia
// del nivel). Se genera la primera vez que se descarga y se guarda en el bucket «certificados». Lo usa solo el servidor.
import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { CREDITO_INSIGNIAS, INSIGNIAS, type ClaveNivel } from "./insignias";
import { textosCertificado } from "./niveles";

export type DatosCertificado = { nombre: string; nivel: ClaveNivel; nivelNombre: string; fecha: string; codigo: string; sitio: string };

const hex = (h: string) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const rgbTexto = (t: string) => {
  const [r, g, b] = t.split(",").map((x) => Number(x.trim()) / 255);
  return rgb(r, g, b);
};
const TINTA = hex("#0b1a33");
const APAGADO = hex("#55667f");
const AZUL = hex("#0070f8");
const GLOW = hex("#0058c4");
const LINEA = hex("#d6e2f3");
const FONDO = hex("#eef3fb");

// Fuentes y logo: se leen una vez por instancia (next.config: outputFileTracingIncludes los lleva a Vercel)
let recursos: Promise<{ regular: Uint8Array; negrita: Uint8Array; logo: Uint8Array }> | null = null;
function leerRecursos() {
  recursos ??= Promise.all([
    readFile(join(process.cwd(), "src/lib/niveles/fuentes/Inter-Regular.ttf")),
    readFile(join(process.cwd(), "src/lib/niveles/fuentes/Inter-Bold.ttf")),
    readFile(join(process.cwd(), "public/marca/logo.png")),
  ]).then(([regular, negrita, logo]) => ({ regular, negrita, logo }));
  return recursos;
}

// Texto centrado que se encoge hasta caber en el ancho
function centrado(page: PDFPage, texto: string, y: number, fuente: PDFFont, tam: number, color = TINTA, ancho = 680) {
  let t = tam;
  while (t > 10 && fuente.widthOfTextAtSize(texto, t) > ancho) t -= 1;
  const w = fuente.widthOfTextAtSize(texto, t);
  page.drawText(texto, { x: (page.getWidth() - w) / 2, y, size: t, font: fuente, color });
}

export async function crearPdfCertificado(d: DatosCertificado): Promise<Uint8Array> {
  const { regular, negrita, logo } = await leerRecursos();
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(`Certificado de ${d.nivelNombre} · Código Maestria`);
  pdf.setAuthor("Código Maestria");
  pdf.setCreator("Código Maestria");
  const [fr, fb, img] = await Promise.all([pdf.embedFont(regular, { subset: true }), pdf.embedFont(negrita, { subset: true }), pdf.embedPng(logo)]);
  const t = textosCertificado(d);
  const ins = INSIGNIAS[d.nivel];

  const page = pdf.addPage([842, 595]);
  const W = page.getWidth();
  page.drawRectangle({ x: 0, y: 0, width: W, height: 595, color: FONDO });
  page.drawRectangle({ x: 28, y: 28, width: W - 56, height: 539, color: rgb(1, 1, 1), borderColor: LINEA, borderWidth: 1.2 });
  page.drawRectangle({ x: 28, y: 561, width: W - 56, height: 6, color: AZUL });

  // Marca arriba a la izquierda: placa del logo + «Código MaestrIA» (solo el logo escribe «IA» en azul, §4.2)
  page.drawImage(img, { x: 58, y: 506, width: 30, height: 30 });
  page.drawText("Código Maestr", { x: 98, y: 515, size: 15, font: fb, color: TINTA });
  page.drawText("IA", { x: 98 + fb.widthOfTextAtSize("Código Maestr", 15), y: 515, size: 15, font: fb, color: GLOW });

  // Insignia del nivel: círculo con su color, anillo y el dibujo en blanco
  const cx = W / 2;
  const cy = 440;
  page.drawCircle({ x: cx, y: cy, size: 46, color: rgbTexto(ins.c2) });
  page.drawCircle({ x: cx, y: cy, size: 41, color: rgbTexto(ins.c1) });
  const escala = 52 / 512;
  page.drawSvgPath(ins.d, { x: cx - 26, y: cy + 26, scale: escala, color: rgb(1, 1, 1) });

  centrado(page, t.etiqueta, 368, fb, 10.5, GLOW);
  centrado(page, t.titulo, 330, fb, 34);
  centrado(page, t.otorgado, 292, fr, 13, APAGADO);
  centrado(page, t.nombre, 250, fb, 30, AZUL);
  centrado(page, t.motivo, 214, fr, 13, APAGADO);

  // Pie: fecha a la izquierda; código y enlace de verificación a la derecha
  page.drawLine({ start: { x: 58, y: 128 }, end: { x: W - 58, y: 128 }, thickness: 0.8, color: LINEA });
  page.drawText("Fecha", { x: 58, y: 104, size: 9.5, font: fb, color: GLOW });
  page.drawText(t.fecha, { x: 58, y: 86, size: 12.5, font: fr, color: TINTA });
  const derecha = (texto: string, y: number, f: PDFFont, tam: number, color = TINTA) =>
    page.drawText(texto, { x: W - 58 - f.widthOfTextAtSize(texto, tam), y, size: tam, font: f, color });
  derecha("Verifica este certificado", 104, fb, 9.5, GLOW);
  derecha(t.verificar, 86, fr, 11, TINTA);
  derecha(t.codigo, 70, fr, 9.5, APAGADO);
  page.drawText(CREDITO_INSIGNIAS, { x: 58, y: 44, size: 7, font: fr, color: APAGADO });

  return pdf.save();
}
