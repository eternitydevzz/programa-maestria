// Orden distinto de preguntas y respuestas en cada intento (27 nov). Sin dependencias: se prueba con Vitest.
// El servidor (corregir_test) corrige en el orden original: respuestasOriginales() deshace el barajado antes de enviar.
type Pregunta = { p: string; o: string[] };
export type TestBarajable = { id: string; titulo: string; preguntas: Pregunta[] };
// orig: índice de la pregunta en el test; mapa[j]: índice original de la opción que se enseña en el sitio j
export type TestBarajado = { id: string; titulo: string; preguntas: (Pregunta & { orig: number; mapa: number[] })[] };

// Generador con semilla (mulberry32): el mismo intento se ve igual si se vuelve a pintar
function aleatorio(semilla: number): () => number {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fisher-Yates sobre una copia
function barajar<T>(lista: readonly T[], azar: () => number): T[] {
  const r = [...lista];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export function barajarTest(t: TestBarajable, semilla: number): TestBarajado {
  const azar = aleatorio(semilla);
  const orden = barajar(t.preguntas.map((_, i) => i), azar);
  return {
    id: t.id,
    titulo: t.titulo,
    preguntas: orden.map((orig) => {
      const mapa = barajar(t.preguntas[orig].o.map((_, j) => j), azar);
      return { p: t.preguntas[orig].p, o: mapa.map((j) => t.preguntas[orig].o[j]), orig, mapa };
    }),
  };
}

// elegidas[k] = opción elegida en pantalla para la pregunta que se enseñó en el sitio k → respuestas en el orden original
export function respuestasOriginales(b: TestBarajado, elegidas: number[]): number[] {
  const r = Array<number>(b.preguntas.length).fill(-1);
  b.preguntas.forEach((p, k) => { r[p.orig] = p.mapa[elegidas[k]] ?? -1; });
  return r;
}
