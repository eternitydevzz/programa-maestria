// Panel → Sistemas (plan §8.6e): lo que se valida al guardar un sistema y su guía por pasos. Los textos de la guía admiten
// <b>, <code> y <a href="https://…"> (técnico §9): todo lo demás se quita. Sin dependencias de servidor: Vitest.
import { z } from "zod";

const ETIQUETA = /<\/?([a-zA-Z0-9]+)([^>]*)>/g;

// Deja solo <b>, </b>, <code>, </code>, <a href="https://…"> y </a> (sin otros atributos); el resto de etiquetas se borra
export function limpiarHtml(texto: string): string {
  return texto.replace(ETIQUETA, (todo, nombre: string, attrs: string) => {
    const n = nombre.toLowerCase();
    const cierre = todo.startsWith("</");
    if (n === "b" || n === "code") return cierre ? `</${n}>` : `<${n}>`;
    if (n === "a") {
      if (cierre) return "</a>";
      const href = /href\s*=\s*"(https:\/\/[^"\s<>]+)"/i.exec(attrs)?.[1];
      return href ? `<a href="${href}" target="_blank" rel="noopener noreferrer">` : "";
    }
    return "";
  });
}

const texto = (max: number) => z.string().trim().max(max).transform(limpiarHtml);
const opcional = (max: number) => z.string().trim().max(max).transform((v) => (v ? limpiarHtml(v) : undefined)).optional();

export const esquemaPaso = z.object({
  id: z.string().trim().regex(/^[a-z0-9-]{1,60}$/, "El id del paso: minúsculas, números y guiones"),
  h: texto(140).pipe(z.string().min(2, "Cada paso necesita un título")),
  porque: texto(800),
  tu: opcional(800),
  prompt: z.string().trim().min(5, "Cada paso necesita su prompt").max(6000),   // el prompt se copia tal cual: texto plano
  veras: opcional(800),
  aviso: opcional(800),
});

export const esquemaSistema = z.object({
  id: z.uuid().nullable(),
  slug: z.string().trim().regex(/^[a-z0-9-]{2,60}$/, "El slug: minúsculas, números y guiones"),
  titulo: z.string().trim().min(2).max(80),
  resumen: z.string().trim().min(10, "Escribe un resumen (mínimo 10 caracteres)").max(600),
  nivel: z.enum(["Inicial", "Intermedio", "Avanzado"]),
  plataforma: z.string().trim().min(2).max(80),
  tiempo_instalacion: z.string().trim().min(1).max(40),
  stack: z.array(z.string().trim().min(1).max(40)).max(12),
  repo_nombre: z.string().trim().regex(/^[A-Za-z0-9._-]{1,100}$/, "El nombre del repo: letras, números, puntos, guiones"),
  guia: z.object({
    resumen: texto(1500),
    pasos: z.array(esquemaPaso).max(30),
    siFalla: texto(1500),
    reglas: z.array(texto(300)).max(15),
  }),
});
export type SistemaEditable = z.input<typeof esquemaSistema>;

// Ordenar: la lista entera de ids, sin repetidos
export const esquemaOrden = z.array(z.uuid()).min(1).max(50).refine((ids) => new Set(ids).size === ids.length, "Hay ids repetidos");

// «Prepara tu Mac» → «prepara-tu-mac» (id de un paso nuevo)
export const aId = (t: string): string =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "paso";
