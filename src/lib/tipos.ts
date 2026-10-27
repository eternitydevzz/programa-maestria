// Tipos compartidos entre servidor y navegador (sin acceso a disco).
export type Clase = {
  num: string;
  titulo: string;
  tipo: "grabada" | "recurso";
  activo: string | null;
  video?: string;
};
export type Grupo = { nombre: string; clases: Clase[] };
export type Modulo = {
  slug: string;
  codigo: string;
  titulo: string;
  estado: "disponible" | "nuevo";
  fase: number | null;
  semanas: string;
  totalClases: number;
  portada: string;
  enlace?: string;
  grupos: Grupo[];
};
export type Fase = { fase: number; semanas: string; clases: number; modulos: Modulo[] };
export type Sistema = {
  slug: string;
  nombre: string;
  plataforma: string;
  nivel: string;
  descripcion: string;
  stack: string[];
  tiempo: string;
  indice: { id: string; label: string }[];
  html: string;
  repo: string;
  portada?: string; // imagen 16:9 en public/sistemas; sin ella se pinta el degradado de su color
};

export const SEMANA_ACTUAL = 24;
export const TOTAL_SEMANAS = 24;

// Color de cada sistema (r, g, b) para su cabecera visual; los mismos tonos de las rutas de la biblioteca
const COLORES_SISTEMA = ["0, 112, 248", "32, 201, 151", "164, 107, 255", "255, 95, 162", "255, 154, 60", "26, 160, 255", "99, 102, 241", "234, 179, 8", "20, 184, 166", "227, 93, 18"];
export const colorSistema = (i: number): string => COLORES_SISTEMA[i % COLORES_SISTEMA.length];

export const clasesDe =(m: Modulo): Clase[] => m.grupos.flatMap((g) => g.clases);
