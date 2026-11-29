// Editor de tests del panel (Cristian, 3 nov): la forma de un test que guarda el equipo. Sin dependencias de servidor:
// se prueba con Vitest. Mismas reglas que la tabla tests (o de un módulo o de un nivel; 10 preguntas de 4 respuestas).
import { z } from "zod";

export const NIVELES_TEST = ["aprendiz", "explorador", "mago", "maestro", "gran_maestro"] as const;

export const esquemaPregunta = z.object({
  p: z.string().trim().min(3, "Escribe la pregunta").max(300, "La pregunta es demasiado larga"),
  o: z.array(z.string().trim().min(1, "Escribe las 4 respuestas").max(200, "Una respuesta es demasiado larga")).length(4, "Cada pregunta lleva 4 respuestas"),
  c: z.number().int().min(0).max(3),
  // Explicación que ve el alumno si la falla (Jose, 27 nov: «la correcta y por qué»)
  e: z.string().trim().max(600, "La explicación es demasiado larga").optional().default(""),
});

export const esquemaTest = z.object({
  id: z.uuid().nullable(),
  titulo: z.string().trim().min(2, "Escribe el título").max(120, "El título es demasiado largo"),
  destino: z.union([z.object({ modulo: z.uuid() }), z.object({ nivel: z.enum(NIVELES_TEST) })]),
  preguntas: z.array(esquemaPregunta).min(1, "Añade al menos una pregunta").max(30, "Como mucho 30 preguntas"),
  publicado: z.boolean(),
});
export type TestEditor = z.infer<typeof esquemaTest>;

export const preguntaVacia = (): z.infer<typeof esquemaPregunta> => ({ p: "", o: ["", "", "", ""], c: 0, e: "" });
