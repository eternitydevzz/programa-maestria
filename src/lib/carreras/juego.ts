// Carreras (mejora 17, 1 dic; maqueta A «Pista arcade»). Lo que la pantalla necesita saber de cada nivel, sin red ni base
// de datos: se prueba con Vitest. Las reglas de verdad (tiempo, puntos, rotaciones) están en el servidor (migración C6).

export type Modo = "superviviente" | "hardcore";
export type Nivel = {
  modo: Modo; nivel: number; superadas: number; bloqueado_hasta: string | null; espera_hasta: string | null; listo: boolean;
  total: number; puntos: number; segundos: number;
};
export type EstadoCarreras = { ahora: string; hoy_quedan?: number; manana?: string; semana_completada?: boolean; lunes?: string; temporada: { numero: number; empieza: string; termina: string } | null; niveles: Nivel[] };
export type Pregunta = { n: number; total: number; p: string; o: string[]; segundos: number };
export type Respuesta =
  | { resultado: "siguiente"; pregunta: Pregunta }
  | { resultado: "superada"; puntos: number }
  | { resultado: "game_over"; motivo: "tiempo" | "fallo"; n: number };

export const NOMBRE_MODO: Record<Modo, string> = { superviviente: "Superviviente", hardcore: "Hardcore" };
export const ESPERA_MS = 3 * 60_000;

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
// «2026-12-02» → «2 dic» (las fechas de temporada son días de Nueva York: no se pasan por la zona del navegador)
export const fechaCorta = (dia: string): string => { const [, m, d] = dia.split("-").map(Number); return `${d} ${MESES[m - 1]}`; };
export const cuenta = (ms: number): string => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

export type Boton = { puede: boolean; texto: string; detalle: string };
// hoyQuedan: partidas que le quedan hoy entre todos los niveles (máximo 3 al día, Cristian 2 dic)
export function botonNivel(n: Nivel, ahora: number, hoyQuedan = 3, semanaCompletada = false): Boton {
  if (n.bloqueado_hasta) return { puede: false, texto: fechaCorta(n.bloqueado_hasta), detalle: `Superado 3 de 3 · se renueva el ${fechaCorta(n.bloqueado_hasta)}` };
  if (!n.listo) return { puede: false, texto: "Pronto", detalle: "Preguntas de esta temporada en camino" };
  if (semanaCompletada) return { puede: false, texto: "Lunes", detalle: "Ya completaste tu carrera de esta semana" };
  if (hoyQuedan <= 0) return { puede: false, texto: "Mañana", detalle: "Ya jugaste tus 3 partidas de hoy" };
  const espera = n.espera_hasta ? new Date(n.espera_hasta).getTime() - ahora : 0;
  if (espera > 0) return { puede: false, texto: cuenta(espera), detalle: `Puedes volver a intentarlo en ${cuenta(espera)}` };
  return { puede: true, texto: "Jugar", detalle: n.superadas ? `Superado ${n.superadas} de 3 esta temporada` : "Sin superar todavía" };
}

// Mensajes de los errores del servidor (raise exception '<código>')
const ERRORES: Record<string, string> = {
  sin_acceso: "Carreras no está disponible para tu cuenta.",
  sin_temporada: "Ahora mismo no hay ninguna temporada abierta.",
  nivel_completo: "Ya superaste este nivel 3 veces esta temporada.",
  espera: "Tienes que esperar 3 minutos desde tu último GAME OVER (en cualquier nivel).",
  limite_diario: "Ya jugaste tus 3 partidas de hoy. Vuelve mañana.",
  limite_semanal: "Ya completaste tu carrera de esta semana. Vuelve el lunes.",
  sin_preguntas: "Las preguntas de este nivel todavía no están listas.",
  partida_no_valida: "Esta partida ya terminó.",
  nivel_no_valido: "Ese nivel no existe.",
};
export const mensajeError = (texto: string): string =>
  Object.entries(ERRORES).find(([codigo]) => texto.includes(codigo))?.[1] ?? "No se ha podido. Inténtalo de nuevo.";
