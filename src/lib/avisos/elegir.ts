// Popups del alumno (mejora 8, contrato C7; Cristian 30 nov y 2 dic). Qué popup toca, sin base de datos (Vitest).
// Nunca 2 a la vez y como mucho 1 al día (más el del directo, que va aparte): semanal > test > «sigue por donde lo
// dejaste». Cada uno sale una sola vez por su clave (avisos_vistos): el directo por su id, el día o la semana ISO.
export type TipoAviso = "directo" | "sigue" | "test" | "semanal";
export type Aviso =
  | { tipo: "directo"; clave: string; titulo: string; minutos: number }
  | { tipo: "sigue"; clave: string; clase: { titulo: string; num: string; modulo: string; enlace: string } }
  | { tipo: "test"; clave: string; test: { titulo: string; puntos: number; enlace: string } }
  | { tipo: "semanal"; clave: string; hechasSemana: number; tareas: number; pasos: { texto: string; enlace: string }[] };

// Fecha (AAAA-MM-DD) y semana ISO (AAAA-Www) en la zona del alumno
export function hoyEn(zona: string, ahora = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: zona, year: "numeric", month: "2-digit", day: "2-digit" }).format(ahora);
}
export function semanaIso(fecha: string): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  const dia = (d.getUTCDay() + 6) % 7;                 // lunes = 0
  d.setUTCDate(d.getUTCDate() - dia + 3);              // el jueves de esa semana decide el año
  const enero4 = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const n = 1 + Math.round(((d.getTime() - enero4.getTime()) / 86_400_000 - 3 + ((enero4.getUTCDay() + 6) % 7)) / 7);
  return `${d.getUTCFullYear()}-W${String(n).padStart(2, "0")}`;
}

type Entrada = {
  hoy: string; vistos: { tipo: TipoAviso; clave: string; visto_en: string }[]; zona: string;
  directo: { id: string; titulo: string; minutos: number } | null;   // ya filtrado: interruptor encendido y en sus 10 min
  siguiente: { titulo: string; num: string; modulo: string; enlace: string } | null;
  test: { titulo: string; puntos: number; enlace: string } | null;
  semanal: { hechasSemana: number; tareas: number; pasos: { texto: string; enlace: string }[] } | null;
};

export function elegirAviso(e: Entrada): Aviso | null {
  const visto = (tipo: TipoAviso, clave: string) => e.vistos.some((v) => v.tipo === tipo && v.clave === clave);
  if (e.directo && !visto("directo", e.directo.id)) return { tipo: "directo", clave: e.directo.id, titulo: e.directo.titulo, minutos: e.directo.minutos };
  // Uno al día como mucho (sin contar el del directo)
  if (e.vistos.some((v) => v.tipo !== "directo" && hoyEn(e.zona, new Date(v.visto_en)) === e.hoy)) return null;
  const semana = semanaIso(e.hoy);
  if (e.semanal && !visto("semanal", semana)) return { tipo: "semanal", clave: semana, ...e.semanal };
  if (e.test && !visto("test", semana)) return { tipo: "test", clave: semana, test: e.test };
  if (e.siguiente && !visto("sigue", e.hoy)) return { tipo: "sigue", clave: e.hoy, clase: e.siguiente };
  return null;
}
