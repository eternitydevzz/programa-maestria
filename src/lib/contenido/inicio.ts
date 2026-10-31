// Clase destacada de Inicio (§7.3; Cristian, 30 oct): la que elige el admin («Destacar en Inicio»); si al alumno no le
// toca verla (módulo cerrado o «solo completo» en el Club), la de por defecto (M01 · Clase 01); si coincide con
// «Continuar» (alumno nuevo), otra de «Empieza por aquí» para no repetir. Sin base de datos: se prueba con Vitest.
type ConId = { id: string };

export function elegirDestacada<C extends ConId>(d: {
  elegidaId: string | null; porDefectoId: string | null; continuarId: string | null; disponibles: C[]; empieza: C[];
}): C | null {
  const busca = (id: string | null) => (id ? d.disponibles.find((c) => c.id === id) : undefined);
  const elegida = busca(d.elegidaId) ?? busca(d.porDefectoId) ?? d.empieza[0] ?? null;
  if (elegida && d.continuarId && elegida.id === d.continuarId) return d.empieza.find((c) => c.id !== d.continuarId) ?? elegida;
  return elegida;
}

// Saludo del hero según «Mago / Maga» (perfiles.tratamiento, §7.3); sin elegir, neutro
export function bienvenida(tratamiento: "masculino" | "femenino" | null): string {
  if (tratamiento === "femenino") return "Bienvenida a";
  if (tratamiento === "masculino") return "Bienvenido a";
  return "Te damos la bienvenida a";
}

// Mini ranking de «Esta semana» (§7.3): los 5 primeros y, si no está entre ellos, su fila al final
export function miniRanking<F extends { soy_yo: boolean }>(filas: F[]): F[] {
  const top = filas.slice(0, 5);
  const yo = filas.find((f) => f.soy_yo);
  return yo && !top.includes(yo) ? [...top, yo] : top;
}

// Días, horas y minutos que faltan para el directo (nunca negativos)
export function faltan(hasta: Date, ahora: Date): { dias: number; horas: number; min: number } {
  const s = Math.max(0, Math.floor((hasta.getTime() - ahora.getTime()) / 1000));
  return { dias: Math.floor(s / 86400), horas: Math.floor((s % 86400) / 3600), min: Math.floor((s % 3600) / 60) };
}

// Estado del último entregable con su etiqueta de color (base.css .tipo)
export const ESTADO_ENTREGABLE = {
  enviado: { texto: "En revisión", color: "naranja" },
  aprobado: { texto: "Aprobado", color: "verde" },
  a_corregir: { texto: "A corregir", color: "rojo" },
} as const;
