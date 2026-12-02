// «Mis tareas» (mejora 15): tipos y orden, sin base de datos (se prueba con Vitest).
export type EstadoTarea = "pendiente" | "hecha" | "aprobada" | "devuelta";
export type Tarea = {
  origen: "clase" | "manual" | "examen" | "nivel";
  id: string; titulo: string; detalle: string; enlace: string | null;
  grupo: string; orden: number;            // «Del equipo» 0 · «Exámenes y tests» 1 · cada módulo 10 + su orden
  num?: string;                            // clase: su número, para ordenar dentro del módulo
  estado: EstadoTarea; marcable: boolean;  // examen y test: los aprueba el propio test, no se marcan a mano
  entregable?: string | null;              // clase del completo: estado de su entregable (enviado, a_corregir, aprobado)
};

const PESO: Record<EstadoTarea, number> = { devuelta: 0, pendiente: 1, hecha: 2, aprobada: 3 };

// Por grupo; dentro, primero lo que hay que hacer (devueltas y pendientes) y luego lo hecho; las clases por número
export function ordenarTareas(t: Tarea[]): Tarea[] {
  return [...t].sort((a, b) => a.orden - b.orden || PESO[a.estado] - PESO[b.estado] || (a.num ?? "").localeCompare(b.num ?? ""));
}

export function agruparTareas(t: Tarea[]): { grupo: string; tareas: Tarea[] }[] {
  const g = new Map<string, Tarea[]>();
  for (const x of t) g.set(x.grupo, [...(g.get(x.grupo) ?? []), x]);
  return [...g].map(([grupo, tareas]) => ({ grupo, tareas }));
}

export const porHacer = (t: Tarea[]): number => t.filter((x) => x.estado === "pendiente" || x.estado === "devuelta").length;

// El módulo en el que está el alumno: el primero abierto que ya empezó y tiene clases sin hacer; si no, el primero
// abierto con clases sin hacer (orden del Classroom). null si lo tiene todo hecho.
type ModuloParaActual = { abierto: boolean; proximamente: boolean; hechas: number; siguienteClase: unknown };
export function moduloActual<M extends ModuloParaActual>(modulos: M[]): M | null {
  const vivos = modulos.filter((m) => m.abierto && !m.proximamente && m.siguienteClase);
  return vivos.find((m) => m.hechas > 0) ?? vivos[0] ?? null;
}
