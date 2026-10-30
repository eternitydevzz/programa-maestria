// «Generar con IA» (Fase 3 · entrega 3): lo que cambia entre lo que hay en la clase y lo que propone la IA, para
// enseñarlo como «Ahora / Nuevo» antes de aceptar. Comparación clásica (la subsecuencia común más larga), sin
// librerías. Sin dependencias de servidor: se prueba con Vitest.
import type { Bloque, Generacion } from "./esquemas";

export type Trozo = { tipo: "igual" | "menos" | "mas"; texto: string };

// Por encima de esto (n × m) la tabla pesaría demasiado en el navegador: se enseña todo fuera y todo nuevo
const MAX_CELDAS = 2_000_000;

// Compara dos listas de piezas (líneas o palabras). Un trozo por pieza, en orden.
export function diferencias(antes: readonly string[], despues: readonly string[]): Trozo[] {
  // Lo igual al principio y al final no hace falta compararlo
  let ini = 0;
  while (ini < antes.length && ini < despues.length && antes[ini] === despues[ini]) ini++;
  let fin = 0;
  while (fin < antes.length - ini && fin < despues.length - ini && antes[antes.length - 1 - fin] === despues[despues.length - 1 - fin]) fin++;
  const a = antes.slice(ini, antes.length - fin);
  const b = despues.slice(ini, despues.length - fin);
  const igual = (xs: readonly string[]) => xs.map((texto): Trozo => ({ tipo: "igual", texto }));
  const cabeza = igual(antes.slice(0, ini));
  const cola = igual(antes.slice(antes.length - fin));

  const n = a.length;
  const m = b.length;
  if (n * m > MAX_CELDAS)
    return [...cabeza, ...a.map((texto): Trozo => ({ tipo: "menos", texto })), ...b.map((texto): Trozo => ({ tipo: "mas", texto })), ...cola];

  // t[i][j] = largo de la parte común más larga de a[i..] y b[j..]
  const t = new Uint32Array((n + 1) * (m + 1));
  const at = (i: number, j: number) => i * (m + 1) + j;
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      t[at(i, j)] = a[i] === b[j] ? t[at(i + 1, j + 1)] + 1 : Math.max(t[at(i + 1, j)], t[at(i, j + 1)]);

  const medio: Trozo[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { medio.push({ tipo: "igual", texto: a[i] }); i++; j++; }
    else if (t[at(i + 1, j)] >= t[at(i, j + 1)]) medio.push({ tipo: "menos", texto: a[i++] });
    else medio.push({ tipo: "mas", texto: b[j++] });
  }
  while (i < n) medio.push({ tipo: "menos", texto: a[i++] });
  while (j < m) medio.push({ tipo: "mas", texto: b[j++] });
  return [...cabeza, ...medio, ...cola];
}

// Palabras, espacios y signos por separado: así «terminal.» y «terminal ahora.» comparten «terminal» y el punto
const piezas = (texto: string) => texto.match(/[\p{L}\p{N}]+|\s+|[^\p{L}\p{N}\s]/gu) ?? [];

// Para textos (resumen, tu tarea): por palabras, juntando los trozos seguidos del mismo tipo
export function diferenciasTexto(antes: string, despues: string): Trozo[] {
  const juntos: Trozo[] = [];
  for (const t of diferencias(piezas(antes), piezas(despues))) {
    const ultimo = juntos.at(-1);
    if (ultimo && ultimo.tipo === t.tipo) ultimo.texto += t.texto;
    else juntos.push({ ...t });
  }
  return juntos;
}

export const hayCambios = (trozos: readonly Trozo[]) => trozos.some((t) => t.tipo !== "igual");

// Cada bloque como líneas que se pueden comparar (lo que hay ahora y lo que propone la IA tienen la misma forma)
export function lineasDeBloque(bloque: Bloque, valor: unknown): string[] {
  if (valor === null || valor === undefined) return [];
  switch (bloque) {
    case "resumen":
    case "tu_tarea":
      return (valor as string).trim() ? [(valor as string).trim()] : [];
    case "checklist":
    case "rubrica":
      return valor as string[];
    case "prompts":
      return (valor as Generacion["prompts"]).map((p) => `${p.titulo}: ${p.texto.replace(/\s+/g, " ")}`);
    case "diagrama": {
      const d = valor as Generacion["diagrama"];
      const titulo = new Map(d.nodos.map((n) => [n.id, n.titulo]));
      return [
        ...d.nodos.map((n) => `[${n.tipo ?? "paso"}] ${n.titulo}`),
        ...d.flechas.map((f) => `${titulo.get(f.de) ?? f.de} → ${titulo.get(f.a) ?? f.a}`),
      ];
    }
    case "faq":
      return (valor as Generacion["faq"]).map((f) => `P: ${f.pregunta} — R: ${f.respuesta.replace(/\s+/g, " ")}`);
  }
  return [];
}

// Lo que se pinta a cada lado: «Ahora» (igual + lo que se va) o «Nuevo» (igual + lo que entra). Un espacio igual entre
// dos cambios va con ellos, y los trozos seguidos del mismo tipo se juntan: el resaltado sale de una pieza.
export function ladoDe(trozos: readonly Trozo[], lado: "antes" | "nuevo"): Trozo[] {
  const marca = lado === "antes" ? "menos" : "mas";
  const vis = trozos.filter((t) => t.tipo === "igual" || t.tipo === marca);
  const juntos: Trozo[] = [];
  vis.forEach((t, i) => {
    const entreCambios = t.tipo === "igual" && !t.texto.trim() && vis[i - 1]?.tipo === marca && vis[i + 1]?.tipo === marca;
    const tipo = entreCambios ? marca : t.tipo;
    const ultimo = juntos.at(-1);
    if (ultimo && ultimo.tipo === tipo) ultimo.texto += t.texto;
    else juntos.push({ tipo, texto: t.texto });
  });
  return juntos;
}
