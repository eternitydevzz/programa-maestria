// Ranking (Fase 4): periodos y cómo se ganan los puntos. Sin dependencias de servidor: se prueba con Vitest.
import { z } from "zod";

export const PERIODOS = [
  { clave: "7d", texto: "7 días" },
  { clave: "30d", texto: "30 días" },
  { clave: "siempre", texto: "Siempre" },
] as const;
export type Periodo = (typeof PERIODOS)[number]["clave"];

// Lo que llega en ?periodo=: si no es válido, 30 días (como la maqueta)
export const esquemaPeriodo = z.enum(["7d", "30d", "siempre"]).catch("30d");

export type FilaRanking = { puesto: number; nombre: string; foto_url: string | null; nivel: string | null; nivel_nombre: string | null; puntos: number; soy_yo: boolean; estrellas?: number };

// En la tabla, el podio y el mini ranking de Inicio solo salen alumnos con puntos; tampoco «Tú» con 0 (Cristian, 3 nov).
// ranking() de la base sí devuelve tu fila aunque tengas 0.
export const soloConPuntos = (filas: FilaRanking[]): FilaRanking[] => filas.filter((f) => f.puntos > 0);

export type NivelRanking = { nivel: string; m: string; f: string; puntos: number; alumnos: number };

// Lo que devuelve mi_nivel() (técnico §3.6)
export type MiNivel = {
  nivel: string | null;
  nombre: string | null;
  puntos: number;
  siguiente: string | null;
  siguiente_nivel: string | null;
  siguiente_puntos: number | null;
  faltan_puntos: number;
  faltan_entregables: number | null;
  faltan_dias: number | null;
};

// Cómo se ganan (ajustes.puntos); los de entregables y directos, solo en el completo
export type ReglasPuntos = Partial<Record<"clase" | "modulo" | "entregable_enviado" | "entregable_aprobado" | "directo" | "comentario" | "publicacion" | "test", number>>;
export function comoSeGanan(p: ReglasPuntos, completo: boolean): { texto: string; puntos: number }[] {
  const filas: [keyof ReglasPuntos, string, boolean][] = [
    ["clase", "Clase completada", true],
    ["modulo", "Módulo completo", true],
    ["entregable_enviado", "Entregable enviado", completo],
    ["entregable_aprobado", "Entregable aprobado", completo],
    ["directo", "Entrar a un directo", completo],
  ];
  return filas.filter(([k, , ver]) => ver && typeof p[k] === "number").map(([k, texto]) => ({ texto, puntos: p[k]! }));
}

// 1.420 (como la maqueta): es-ES no agrupa los números de 4 cifras si no se le pide
const formato = new Intl.NumberFormat("es-ES", { useGrouping: "always" });
export const cifra = (n: number): string => formato.format(n);

// «1.420 / 1.800 · te faltan 380 puntos y 3 entregables aprobados para Maestra»
export function textoFalta(n: MiNivel): string {
  if (!n.siguiente || n.siguiente_puntos === null) return `${cifra(n.puntos)} puntos · has llegado al nivel más alto`;
  const partes = [];
  if (n.faltan_puntos > 0) partes.push(`${cifra(n.faltan_puntos)} puntos`);
  if (n.faltan_entregables) partes.push(`${n.faltan_entregables} ${n.faltan_entregables === 1 ? "entregable aprobado" : "entregables aprobados"}`);
  if (n.faltan_dias) partes.push(`${n.faltan_dias} ${n.faltan_dias === 1 ? "día" : "días"} desde tu alta`);
  const total = `${cifra(n.puntos)} / ${cifra(n.siguiente_puntos)}`;
  return partes.length ? `${total} · te faltan ${partes.join(" y ")} para ${n.siguiente}` : `${total} · ya casi eres ${n.siguiente}`;
}

// % de la barra «Tú»: lo avanzado entre el mínimo de su nivel y el del siguiente (no desde 0). Sin siguiente nivel, 100.
// Si tiene los puntos pero le falta otro requisito (días, entregables), se queda en 100 hasta que suba.
export function progresoNivel(yo: Pick<MiNivel, "nivel" | "puntos" | "siguiente_puntos">, niveles: Pick<NivelRanking, "nivel" | "puntos">[]): number {
  if (!yo.siguiente_puntos) return 100;
  const desde = niveles.find((n) => n.nivel === yo.nivel)?.puntos ?? 0;
  const tramo = yo.siguiente_puntos - desde;
  if (tramo <= 0) return 100;
  return Math.min(100, Math.max(0, ((yo.puntos - desde) / tramo) * 100));
}
