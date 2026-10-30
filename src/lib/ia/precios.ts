// Precio de cada modelo en dólares por millón de tokens y coste de una llamada (plan técnico §8.3). Sin dependencias de
// servidor: se prueba con Vitest. Fuente: skill claude-api (tabla del 6 oct 2026); la escritura en caché es 1,25 × la
// entrada (caché de 5 min). ⚠️ Volver a comprobarlos en la Fase C con la cuenta.
export const PRECIOS = {
  "claude-sonnet-5-5": { entrada: 2, salida: 10, cacheLectura: 0.2, cacheEscritura: 2.5 },
  "claude-opus-5-5": { entrada: 4, salida: 20, cacheLectura: 0.2, cacheEscritura: 5 },
  simulador: { entrada: 0, salida: 0, cacheLectura: 0, cacheEscritura: 0 },
} as const;

export type Modelo = keyof typeof PRECIOS;

export type Uso = { tokensIn: number; tokensOut: number; cacheLectura?: number; cacheEscritura?: number };

export const esModeloConocido = (modelo: string): modelo is Modelo => Object.hasOwn(PRECIOS, modelo);

// Un modelo sin precio no se apunta con coste 0 (el gasto saldría mal en el panel): da error
export function calcularCoste(modelo: string, uso: Uso): number {
  if (!esModeloConocido(modelo)) throw new Error(`No hay precio para el modelo «${modelo}» (src/lib/ia/precios.ts).`);
  const p = PRECIOS[modelo];
  const dolares =
    (uso.tokensIn * p.entrada + uso.tokensOut * p.salida + (uso.cacheLectura ?? 0) * p.cacheLectura + (uso.cacheEscritura ?? 0) * p.cacheEscritura) / 1_000_000;
  return Math.round(dolares * 100_000) / 100_000; // generaciones_ia.coste es numeric(10,5)
}
