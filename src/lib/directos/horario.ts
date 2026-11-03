// Directos L/X/V (plan §5.2 y §7.8): se programan en hora de Nueva York (cambia sola con el horario de verano) y se
// enseñan en la zona del navegador del alumno. Sin dependencias de servidor: se prueba con Vitest.
import { z } from "zod";
import { enNuevaYork } from "@/lib/horario";

export type ConfigDirectos = { dias: number[]; hora: string; zona: string; duracion_min: number; titulo?: string };
export const CONFIG_POR_DEFECTO: ConfigDirectos = { dias: [1, 3, 5], hora: "19:00", zona: "America/New_York", duracion_min: 60, titulo: "Directo L · X · V" };

const MIN = 60_000;
export const ANTES_MIN = 10;   // «Unirme» se activa 10 minutos antes (plan §7.8)

// Los directos de la serie: N semanas desde una fecha (AAAA-MM-DD, calendario de Nueva York), en los días de la
// semana elegidos (0 = domingo … 6 = sábado), a la hora de Nueva York
export function serie(desde: string, semanas: number, cfg: Pick<ConfigDirectos, "dias" | "hora">): Date[] {
  const [a, m, d] = desde.split("-").map(Number);
  const fuera: Date[] = [];
  for (let i = 0; i < semanas * 7; i++) {
    const dia = new Date(Date.UTC(a, m - 1, d + i));
    if (!cfg.dias.includes(dia.getUTCDay())) continue;
    fuera.push(enNuevaYork(dia.toISOString().slice(0, 10), `${cfg.hora}:00`));
  }
  return fuera;
}

export type Ventana = "pronto" | "abierta" | "terminado";
export function ventana(inicio: string | Date, duracionMin: number, ahora = Date.now()): Ventana {
  const t = new Date(inicio).getTime();
  if (ahora < t - ANTES_MIN * MIN) return "pronto";
  if (ahora < t + duracionMin * MIN) return "abierta";
  return "terminado";
}

// «lunes, 2 de noviembre» y «19:00» en una zona (la del navegador del alumno)
export function enZona(iso: string, zona: string): { dia: string; hora: string; clave: string } {
  const d = new Date(iso);
  const dia = d.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: zona });
  const hora = d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: zona });
  const clave = new Intl.DateTimeFormat("en-CA", { timeZone: zona, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  return { dia, hora, clave };
}

// «Semana tipo» del Calendario (Cristian, 3 nov): el título del próximo directo de ese día de la semana (en Nueva York),
// no el título general del ajuste; si no hay ninguno programado, «Directo»
const DIA_NY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export function tituloDelDia(directos: { titulo: string; inicio: string; duracion_min: number }[], dia: number, ahora: number): string {
  const d = directos.find((x) => DIA_NY.indexOf(new Date(x.inicio).toLocaleDateString("en-US", { weekday: "short", timeZone: "America/New_York" })) === dia
    && ventana(x.inicio, x.duracion_min, ahora) !== "terminado");
  return d?.titulo ?? "Directo";
}

export const zonaValida = (zona: string): boolean => {
  try {
    new Intl.DateTimeFormat("es", { timeZone: zona });
    return true;
  } catch {
    return false;
  }
};

// La zona que manda el navegador (Intl): un nombre de la base de zonas («Europe/Madrid», «UTC»), no un desfase
// («+02:00»), porque Postgres la usa con «at time zone». null si no sirve.
export const zonaDelNavegador = (zona: unknown): string | null => {
  if (typeof zona !== "string") return null;
  const z = zona.trim();
  return z.length <= 64 && /^(UTC|[A-Za-z]+(\/[A-Za-z0-9_+-]+){1,2})$/.test(z) && zonaValida(z) ? z : null;
};

// Google Calendar recibe la hora en UTC (plan §5.2)
export function enlaceGoogle(titulo: string, inicio: string, duracionMin: number, detalle = ""): string {
  const utc = (t: number) => new Date(t).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const t = new Date(inicio).getTime();
  const q = new URLSearchParams({ action: "TEMPLATE", text: `Directo Código Maestria · ${titulo}`, dates: `${utc(t)}/${utc(t + duracionMin * MIN)}`, details: detalle });
  return `https://calendar.google.com/calendar/render?${q}`;
}

export const esquemaUnirme = z.object({ que_quiere_ver: z.string().trim().min(3, "Cuéntanos qué te gustaría ver (mínimo 3 caracteres)").max(500, "Máximo 500 caracteres") });

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida");
const hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora no válida (HH:MM)");
export const esquemaDirecto = z.object({
  titulo: z.string().trim().min(2, "Escribe un título").max(120),
  tipo: z.enum(["semanal", "especial"]),
  host: z.string().trim().max(80).transform((v) => v || null),
  fecha, hora,
  duracion_min: z.coerce.number().int().min(15).max(240),
  enlace_sala: z.string().trim().max(500).refine((v) => v === "" || /^https:\/\/\S+$/.test(v), "El enlace de la sala empieza por https://").transform((v) => v || null),
  modulo_id: z.union([z.literal(""), z.uuid()]).transform((v) => v || null),
  descripcion: z.string().trim().max(1000).transform((v) => v || null),
});
export const esquemaSerie = z.object({ desde: fecha, semanas: z.coerce.number().int().min(1).max(26) });
