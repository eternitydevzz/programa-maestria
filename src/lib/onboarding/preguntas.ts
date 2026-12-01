// Las 10 preguntas del onboarding (mejora 5, 1 dic), copiadas tal cual del formulario de GHL guardado en
// ACADEMY/respaldos/ghl-onboarding/onboarding-page-973344.html (mismo id, texto, orden, opciones y emojis).
// Sin dependencias de servidor: se prueba con Vitest. Las respuestas se guardan en onboarding.respuestas (jsonb).
import { z } from "zod";

export type Tipo = "opcion" | "varias" | "abierta";
export type Pregunta = {
  id: string; tipo: Tipo; texto: string;
  opciones?: readonly (readonly [string, string])[];   // [texto, emoji]
  ayuda?: string; placeholder?: string;
  otro?: { texto: string; emoji: string; placeholder: string };   // «varias»: «Otro» con su texto
  saltar?: string;                                                  // «abierta»: botón que responde por él
};

export const AYUDA_ABIERTA = "Escríbelo con tus palabras, como se lo contarías a un amigo.";

export const PREGUNTAS_ONBOARDING: readonly Pregunta[] = [
  { id: "canal", tipo: "opcion", texto: "¿Cómo nos conociste?", opciones: [
    ["Instagram", "📸"], ["TikTok", "🎵"], ["YouTube", "▶️"], ["Un anuncio", "📣"], ["Me lo recomendó alguien", "🤝"], ["Otro", "✨"]] },
  { id: "frustracion", tipo: "abierta", texto: "¿Qué era lo que más te frustraba de tu situación antes de entrar?", placeholder: "Ej.: trabajaba muchas horas y no ganaba lo que quería" },
  { id: "tiempo_decision", tipo: "opcion", texto: "¿Cuánto tardaste en decidirte desde que nos conociste?", opciones: [
    ["Menos de 1 semana", "⚡"], ["1 a 4 semanas", "📅"], ["1 a 3 meses", "🗓️"], ["Más de 3 meses", "⏳"]] },
  { id: "detonante", tipo: "abierta", texto: "¿Cuál fue el detonante final que te hizo entrar al programa?", placeholder: "Ej.: vi a un alumno cerrar su primer cliente" },
  { id: "que_convencio", tipo: "varias", texto: "¿Qué te convenció más para entrar?", ayuda: "Puedes marcar varias.", opciones: [
    ["Los sistemas listos para vender", "🧰"], ["Las llamadas en vivo cada semana", "🎙️"], ["Los resultados de otros alumnos", "🏆"],
    ["El contenido que vi en redes", "📱"], ["La garantía", "🛡️"], ["El precio", "💵"]],
    otro: { texto: "Otro", emoji: "✏️", placeholder: "Cuéntanos qué fue" } },
  // Sin ejemplo a propósito (como en GHL): lo que vale son sus palabras exactas
  { id: "explicacion_amigo", tipo: "abierta", texto: "Si tuvieras que explicarle a un amigo por qué decidiste entrar a Código Maestría, ¿qué le dirías exactamente?",
    ayuda: "Tal cual se lo dirías, con tus palabras.", placeholder: "Escríbelo como se lo mandarías por WhatsApp" },
  { id: "nivel_ia", tipo: "opcion", texto: "¿Cuánto sabes hoy de IA?", opciones: [
    ["Casi nada", "🌱"], ["Uso ChatGPT a veces", "💬"], ["La uso todos los días", "⚙️"], ["Ya creo agentes o automatizaciones", "🤖"]] },
  { id: "casi_no_entra", tipo: "abierta", texto: "¿Hubo algo que casi hizo que no entraras? Si es así, cuéntanoslo.", placeholder: "Ej.: no sabía si iba a tener tiempo", saltar: "No, nada" },
  { id: "freno", tipo: "abierta", texto: "¿Hay algo que te frene o te preocupe antes de empezar?", placeholder: "Ej.: no sé si voy a saber organizarme", saltar: "No, nada" },
  { id: "resultado_6_meses", tipo: "abierta", texto: "¿Qué resultado te gustaría tener dentro de 6 meses?", placeholder: "Ej.: tener 3 clientes pagándome cada mes" },
];

const MAX_ABIERTA = 2000;

// Una respuesta por pregunta, ninguna vacía. «varias»: al menos una opción (o «Otro» con texto); se guarda como lista
const respuesta = (p: Pregunta) => {
  const validas = (p.opciones ?? []).map(([t]) => t);
  if (p.tipo === "opcion") return z.string().refine((v) => validas.includes(v), "Elige una opción");
  if (p.tipo === "varias") {
    return z.object({ opciones: z.array(z.string()).max(validas.length), otro: z.string().trim().max(300).default("") })
      .refine((v) => v.opciones.every((o) => validas.includes(o)), "Elige opciones de la lista")
      .refine((v) => v.opciones.length > 0 || v.otro.length > 0, "Elige al menos una opción")
      .transform((v) => (v.otro ? [...v.opciones, `Otro: ${v.otro}`] : v.opciones));
  }
  return z.string().trim().min(1, "Responde con tus palabras").max(MAX_ABIERTA, "Es demasiado largo");
};

export const esquemaRespuestas = z.object(Object.fromEntries(PREGUNTAS_ONBOARDING.map((p) => [p.id, respuesta(p)]))) as z.ZodType<
  Record<string, string | string[]>, unknown
>;

// Ficha del alumno (Panel → Alumnos): cada pregunta con su respuesta, en orden. Sin respuestas, lista vacía
export function respuestasLegibles(r: Record<string, unknown> | null | undefined): { pregunta: string; respuesta: string }[] {
  if (!r) return [];
  return PREGUNTAS_ONBOARDING.map((p) => {
    const v = r[p.id];
    return { pregunta: p.texto, respuesta: Array.isArray(v) ? v.join(", ") || "—" : typeof v === "string" && v ? v : "—" };
  });
}
