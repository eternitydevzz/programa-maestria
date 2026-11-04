// Filtros de Panel → Alumnos (plan §8.3, como el club): chips con contador y buscador. Sin dependencias de servidor:
// se prueba con Vitest.
import { z } from "zod";

export type FilaAlumno = {
  id: string; nombre: string; email: string; foto_url: string | null; rol: string; plan: string | null; origen: string; estado: string;
  fecha_alta: string; acceso_hasta: string | null; acceso_gratis: boolean; ultimo_acceso: string | null; email_rebota: boolean;
  semana: number | null; avance: number | null; puntos: number; nivel: string | null; tiene_acceso: boolean; borrado_pedido: boolean;
  foto?: string | null;   // URL firmada de su foto (leerAlumnos); foto_url es la ruta del bucket
};

export const FILTROS = [
  { clave: "todos", texto: "Todos" },
  { clave: "club", texto: "Club" },
  { clave: "completo", texto: "Completo" },
  { clave: "pago_fallido", texto: "Pago fallido" },
  { clave: "cancelan", texto: "Cancelan" },
  { clave: "gratis", texto: "Gratis" },
  { clave: "sin_acceso", texto: "Sin acceso" },
  { clave: "equipo", texto: "Equipo" },
] as const;
export type Filtro = (typeof FILTROS)[number]["clave"];
export const esquemaFiltro = z.enum(FILTROS.map((f) => f.clave) as [Filtro, ...Filtro[]]).catch("todos");

const alumno = (f: FilaAlumno) => f.rol === "alumno";
const REGLA: Record<Filtro, (f: FilaAlumno) => boolean> = {
  todos: alumno,
  club: (f) => alumno(f) && f.plan === "membresia",
  completo: (f) => alumno(f) && f.plan === "completo",
  pago_fallido: (f) => alumno(f) && f.estado === "aviso_impago",
  cancelan: (f) => alumno(f) && f.estado === "cancela_al_final",
  gratis: (f) => alumno(f) && f.acceso_gratis && f.tiene_acceso,
  sin_acceso: (f) => alumno(f) && !f.tiene_acceso,
  equipo: (f) => !alumno(f),
};

const normal = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function filtrar(filas: FilaAlumno[], filtro: Filtro, busca = ""): FilaAlumno[] {
  const q = normal(busca.trim());
  return filas.filter((f) => REGLA[filtro](f) && (!q || normal(`${f.nombre} ${f.email}`).includes(q)));
}

export function contar(filas: FilaAlumno[]): Record<Filtro, number> {
  return Object.fromEntries(FILTROS.map((x) => [x.clave, filas.filter(REGLA[x.clave]).length])) as Record<Filtro, number>;
}

// Etiqueta del estado en la tabla (como la maqueta): texto y color de .tipo
export function etiquetaEstado(f: FilaAlumno): { texto: string; color: string } {
  if (f.rol !== "alumno") return { texto: f.rol === "admin" ? "Admin" : f.rol === "editor" ? "Editor" : "Revisor", color: "morado" };
  if (f.estado === "aviso_impago") return { texto: "Pago fallido", color: "rojo" };
  if (f.estado === "cancela_al_final") return { texto: "Cancela al final", color: "naranja" };
  if (!f.tiene_acceso) return { texto: f.estado === "baja" ? "Baja" : "Sin acceso", color: "gris" };
  if (f.acceso_gratis) return { texto: "Gratis", color: "morado" };
  return { texto: "Activo", color: "verde" };
}
