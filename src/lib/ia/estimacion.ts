// Avisos de coste antes de gastar (Fase 3 · entrega 3): «Generar con IA» y «Transcribir con Bunny». Sin dependencias de
// servidor: se prueba con Vitest.
import type { Bloque } from "./esquemas";
import { calcularCoste, type Modelo } from "./precios";

// ⚠️ APROXIMADO (Cristian, 30 oct: vale como aviso): 1 token ≈ 4 caracteres. No está medido en español; la cifra real
// sale de lo que apunta generaciones_ia después de generar (y se mide en la Fase C con la clave).
const CARACTERES_POR_TOKEN = 4;
const TOKENS_INSTRUCCIONES = 1_500; // instrucciones + formato del JSON (aproximado)
const SALIDA_POR_BLOQUE: Record<Bloque, number> = { resumen: 400, tu_tarea: 250, checklist: 400, rubrica: 300, prompts: 1_200, diagrama: 600, faq: 1_200 };

export type Estimacion = { tokensIn: number; tokensOut: number; coste: number };

export function estimarGeneracion(modelo: Modelo, caracteres: number, bloques: readonly Bloque[]): Estimacion {
  const tokensIn = Math.ceil(caracteres / CARACTERES_POR_TOKEN) + TOKENS_INSTRUCCIONES;
  const tokensOut = bloques.reduce((s, b) => s + SALIDA_POR_BLOQUE[b], 0);
  return { tokensIn, tokensOut, coste: calcularCoste(modelo, { tokensIn, tokensOut }) };
}

// Bunny Stream transcribe a $0,10 por minuto e idioma (✅ docs.bunny.net, plan técnico §8.3). Sin duración no hay cifra.
export const PRECIO_BUNNY_MINUTO = 0.1;
export const costeBunny = (minutos: number | null | undefined): number | null =>
  minutos && minutos > 0 ? Math.round(minutos * PRECIO_BUNNY_MINUTO * 100) / 100 : null;

export function formatoDolares(n: number): string {
  if (n === 0) return "$0";
  if (n < 0.01) return "menos de $0,01";
  return `$${n.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
