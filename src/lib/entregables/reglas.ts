// Entregables (Fase 4): lo que se valida del navegador, cuándo se puede enviar, la rúbrica y la pre-revisión de la IA.
// Sin dependencias de servidor: se prueba con Vitest. La base de datos repite estas reglas (RLS y triggers de 0501-0502).
import { z } from "zod";
import { enlaceHttps } from "@/lib/validacion";

export type EstadoEntregable = "enviado" | "aprobado" | "a_corregir";

// Texto (≤ 10.000) y/o enlace https://; al menos uno de los dos
export const esquemaEnvio = z
  .object({
    claseId: z.uuid(),
    texto: z.string().trim().max(10000, "El texto es demasiado largo (máximo 10.000 caracteres)").transform((v) => v || null),
    enlace: z.union([z.literal(""), enlaceHttps]).transform((v) => v || null),
  })
  .refine((d) => d.texto !== null || d.enlace !== null, { message: "Escribe tu entregable o pega un enlace.", path: ["texto"] });

// Pedir cambios necesita feedback (el alumno tiene que saber qué corregir)
export const esquemaRevision = z
  .object({
    id: z.uuid(),
    decision: z.enum(["aprobado", "a_corregir"]),
    feedback: z.string().trim().max(5000, "El feedback es demasiado largo (máximo 5.000 caracteres)"),
  })
  .refine((d) => d.decision === "aprobado" || d.feedback.length > 0, { message: "Escribe qué tiene que corregir.", path: ["feedback"] });

// Se puede enviar si no hay uno esperando revisión y ninguno aprobado (decisión de Cristian, 30 oct)
export function puedeEnviar(estados: EstadoEntregable[]): { si: true } | { si: false; motivo: "pendiente" | "aprobado" } {
  if (estados.includes("aprobado")) return { si: false, motivo: "aprobado" };
  if (estados.includes("enviado")) return { si: false, motivo: "pendiente" };
  return { si: true };
}

// Errores de los triggers (0502) → mensaje para el alumno o el revisor
const MENSAJES: Record<string, string> = {
  ya_pendiente: "Ya tienes un entregable esperando revisión en esta clase.",
  ya_aprobado: "Tu entregable de esta clase ya está aprobado.",
  ya_revisado: "Este entregable ya está revisado.",
  falta_feedback: "Escribe qué tiene que corregir.",
  estado_no_valido: "Esa decisión no es válida.",
};
export function mensajeDeError(textoError: string | undefined): { codigo: string; mensaje: string } | null {
  const codigo = Object.keys(MENSAJES).find((k) => textoError?.includes(k));
  return codigo ? { codigo, mensaje: MENSAJES[codigo] } : null;
}

// Rúbrica vacía en el panel = la genérica (plan §8.4, como system)
export const RUBRICA_GENERICA = [
  "Hace lo que pide «Tu tarea».",
  "Se aplica a un caso o negocio real.",
  "Explica el resultado o enseña una prueba de que funciona.",
];
export const rubricaDe = (rubrica: string[] | null | undefined): string[] => (rubrica?.length ? rubrica : RUBRICA_GENERICA);

// Pre-revisión de la IA: una pista para el revisor, nunca la nota (plan técnico §9)
export const VALORACIONES = ["cumple", "a_medias", "no_cumple", "sin_evaluar"] as const;
export const esquemaPrerevision = z.object({
  criterios: z
    .array(z.object({ criterio: z.string().trim().min(1).max(300), valoracion: z.enum(VALORACIONES), nota: z.string().trim().max(600) }))
    .min(1)
    .max(20),
  resumen: z.string().trim().max(1500),
});
export type Prerevision = z.infer<typeof esquemaPrerevision>;

// Sin clave de Anthropic (decisión de Cristian, 30 oct): cada criterio «sin evaluar (simulador)», coste 0
export function simularPrerevision(rubrica: string[]): Prerevision {
  return {
    criterios: rubrica.slice(0, 20).map((criterio) => ({ criterio: criterio.slice(0, 300), valoracion: "sin_evaluar", nota: "Sin evaluar (simulador)." })),
    resumen: "Pre-revisión del simulador: no hay clave de IA en este entorno. Revisa el entregable a mano.",
  };
}

export const ETIQUETA_VALORACION: Record<(typeof VALORACIONES)[number], string> = {
  cumple: "Cumple",
  a_medias: "A medias",
  no_cumple: "No cumple",
  sin_evaluar: "Sin evaluar",
};

// La maqueta tiene una sola caja («escribe aquí o pega un enlace»): si lo único que hay es un enlace, va como enlace
export function separarEntrega(valor: string): { texto: string; enlace: string } {
  const v = valor.trim();
  return /^https:\/\/\S+$/i.test(v) ? { texto: "", enlace: v } : { texto: v, enlace: "" };
}

// Lo que se manda a la pre-revisión: el texto y el enlace del alumno, sin nuestras etiquetas (L4). Si escribe «</entrega>»
// no puede cerrar el bloque y colar instrucciones. Solo se quitan esas: el resto (código con < y >) llega tal cual.
const ETIQUETAS_PRERREVISION = /<\s*\/?\s*(entrega|clase|tarea|rubrica)\b[^>]*>/gi;
export function entregaParaRevisar(texto: string | null, enlace: string | null): string {
  const limpio = (t: string) => t.replace(ETIQUETAS_PRERREVISION, "[etiqueta quitada]");
  return [texto ? `Texto:\n${limpio(texto)}` : "", enlace ? `Enlace: ${limpio(enlace)}` : ""].filter(Boolean).join("\n\n");
}
