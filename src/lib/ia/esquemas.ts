// Lo que devuelve «Generar con IA» para una clase (Fase 3 · entrega 3): el mismo JSON con Claude o con el simulador.
// Cada bloque tiene la forma de su pestaña del editor (src/lib/clase/contenido.ts); las faq[] van a
// respuestas_guardadas en borrador (origen 'ia_clase') para Maestro. Sin dependencias de servidor: se prueba con Vitest.
import { z } from "zod";
import { esquemaDiagrama, esquemaPaso, esquemaPrompt } from "@/lib/clase/contenido";
import { diagramaValido } from "@/lib/contenido/editor";

export const BLOQUES = ["resumen", "tu_tarea", "checklist", "rubrica", "prompts", "diagrama", "faq"] as const;
export type Bloque = (typeof BLOQUES)[number];

// Va a la API como formato de salida: sin superRefine (la comprobación de las flechas se hace después, en generacionValida)
export const esquemaGeneracion = z.object({
  resumen: z.string().trim().min(1).max(4000),
  tu_tarea: z.string().trim().min(1).max(4000),
  checklist: z.array(esquemaPaso).min(1).max(30),
  rubrica: z.array(z.string().trim().min(1).max(300)).min(1).max(20),
  prompts: z.array(esquemaPrompt).max(20),
  diagrama: esquemaDiagrama,
  faq: z.array(z.object({ pregunta: z.string().trim().min(1).max(300), respuesta: z.string().trim().min(1).max(2000) })).max(10),
});
export type Generacion = z.infer<typeof esquemaGeneracion>;

// Lo que se acepta al final: lo de arriba + que cada flecha del diagrama una recuadros que existen
export const generacionValida = esquemaGeneracion.extend({ diagrama: diagramaValido });
