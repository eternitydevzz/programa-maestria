// Forma del contenido de una clase (clases_contenido): la valida Zod al leerla y al guardarla desde el panel
// (Fase 3, «Generar con IA» produce exactamente esto). Sin dependencias de servidor: se prueba con Vitest.
import { z } from "zod";

export const esquemaPaso = z.string().trim().min(1, "Hay un paso vacío.").max(300, "Cada paso: como mucho 300 caracteres.");
export const esquemaNodo = z.object({
  id: z.string().min(1).max(40),
  titulo: z.string().trim().min(1, "Cada recuadro del diagrama necesita un título.").max(80),
  detalle: z.string().max(400).optional(),
  tipo: z.enum(["inicio", "paso", "decision", "fin"]).optional(),
});
export const esquemaDiagrama = z.object({
  nodos: z.array(esquemaNodo).min(2, "El diagrama necesita al menos 2 recuadros.").max(12, "Como mucho 12 recuadros."),
  flechas: z.array(z.object({ de: z.string(), a: z.string() })).max(20, "Como mucho 20 flechas."),
});
export const esquemaPrompt = z.object({
  titulo: z.string().trim().min(1, "Cada prompt necesita un título.").max(100),
  texto: z.string().trim().min(1, "Hay un prompt sin texto.").max(8000, "Cada prompt: como mucho 8.000 caracteres."),
});

export const esquemaContenido = z.object({
  resumen: z.string().nullable(),
  transcripcion: z.string().nullable(),
  checklist: z.array(esquemaPaso).catch([]),
  diagrama: esquemaDiagrama.nullable().catch(null),
  prompts: z.array(esquemaPrompt).catch([]),
  tu_tarea: z.string().nullable(),
  rubrica: z.array(z.string()).catch([]),
  bunny_video_id: z.string().nullable(),
});

export type Diagrama = z.infer<typeof esquemaDiagrama>;
export type PromptClase = z.infer<typeof esquemaPrompt>;
export type ContenidoClase = z.infer<typeof esquemaContenido>;

// Lee la fila de la base de datos sin romper la página si algún bloque viene mal (ese bloque no sale)
export function leerContenidoSeguro(fila: unknown): ContenidoClase | null {
  if (!fila) return null;
  const r = esquemaContenido.safeParse(fila);
  return r.success ? r.data : null;
}

// Huecos de un prompt: [ASÍ] → se pintan en amarillo para que el alumno los rellene
export function partirHuecos(texto: string): { texto: string; hueco: boolean }[] {
  const partes: { texto: string; hueco: boolean }[] = [];
  let ultimo = 0;
  for (const m of texto.matchAll(/\[[^\]\n]{1,60}\]/g)) {
    if (m.index! > ultimo) partes.push({ texto: texto.slice(ultimo, m.index), hueco: false });
    partes.push({ texto: m[0], hueco: true });
    ultimo = m.index! + m[0].length;
  }
  if (ultimo < texto.length) partes.push({ texto: texto.slice(ultimo), hueco: false });
  return partes;
}

// «Copiar para Claude» (§2 del plan: resumen + transcripción + checklist + prompts), en Markdown que Claude lee bien
export function textoParaClaude(d: { modulo: string; clase: string; resumen: string | null; transcripcion: string | null; checklist: string[]; prompts: PromptClase[] }): string {
  const partes = [`# ${d.modulo} · ${d.clase}`, "Contexto de una clase de Código Maestria. Úsalo para ayudarme a aplicarla a mi caso."];
  if (d.resumen) partes.push(`## Resumen\n${d.resumen}`);
  if (d.checklist.length) partes.push(`## Pasos de la clase\n${d.checklist.map((p, i) => `${i + 1}. ${p}`).join("\n")}`);
  if (d.prompts.length) partes.push(`## Prompts\n${d.prompts.map((p) => `### ${p.titulo}\n${p.texto}`).join("\n\n")}`);
  if (d.transcripcion) partes.push(`## Transcripción\n${d.transcripcion}`);
  return partes.join("\n\n");
}

// Disposición del diagrama: niveles por orden de las flechas (de arriba abajo en móvil, de izquierda a derecha en escritorio)
export function nivelesDiagrama(d: Diagrama): string[][] {
  const entrantes = new Map(d.nodos.map((n) => [n.id, 0]));
  for (const f of d.flechas) if (entrantes.has(f.a)) entrantes.set(f.a, entrantes.get(f.a)! + 1);
  const nivel = new Map<string, number>();
  const cola = d.nodos.filter((n) => entrantes.get(n.id) === 0).map((n) => n.id);
  cola.forEach((id) => nivel.set(id, 0));
  for (let i = 0; i < cola.length; i++) {
    const id = cola[i];
    for (const f of d.flechas.filter((x) => x.de === id)) {
      const n = Math.max(nivel.get(f.a) ?? 0, nivel.get(id)! + 1);
      if (!nivel.has(f.a) || n > nivel.get(f.a)!) {
        nivel.set(f.a, Math.min(n, d.nodos.length));
        if (!cola.includes(f.a)) cola.push(f.a);
      }
    }
  }
  d.nodos.forEach((n) => !nivel.has(n.id) && nivel.set(n.id, 0)); // ciclos o sueltos: al principio
  const filas: string[][] = [];
  for (const n of d.nodos) (filas[nivel.get(n.id)!] ??= []).push(n.id);
  return filas.filter(Boolean);
}
