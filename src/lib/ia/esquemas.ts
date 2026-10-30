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

// Los bloques que elige el editor antes de generar (los 7 del JSON; la skill no la propone la IA: Cristian, 30 oct)
export const NOMBRE_BLOQUE: Record<Bloque, string> = {
  resumen: "Resumen", tu_tarea: "Tu tarea", checklist: "Checklist", rubrica: "Rúbrica", prompts: "Prompts", diagrama: "Diagrama", faq: "Preguntas para Maestro",
};
export const esquemaBloques = z.array(z.enum(BLOQUES)).min(1, "Elige al menos un bloque.").max(BLOQUES.length)
  .transform((b) => BLOQUES.filter((x) => b.includes(x)));

// Solo los bloques elegidos (en tiempo de ejecución; el tipo sigue siendo el del JSON entero, por eso se usa Partial al leer)
const mascara = (bloques: readonly Bloque[]) => Object.fromEntries(bloques.map((b) => [b, true])) as Record<Bloque, true>;
export const esquemaDeBloques = (bloques: readonly Bloque[]) => esquemaGeneracion.pick(mascara(bloques));
export const validarBloques = (bloques: readonly Bloque[]) => generacionValida.pick(mascara(bloques));
export type Propuesta = Partial<Generacion>;

export const soloBloques = (g: Generacion, bloques: readonly Bloque[]): Propuesta =>
  Object.fromEntries(bloques.map((b) => [b, g[b]])) as Propuesta;

// §16: lo que devuelve la IA se guarda sin HTML (React ya lo escapa al pintar; así tampoco queda en la base).
// Quita etiquetas (<b>, <script …>, </p>) y comentarios; un «<» suelto («3 < 5») se queda.
export const sinHtml = (t: string) => t.replace(/<!--[\s\S]*?-->/g, "").replace(/<\/?[a-zA-Z][^<>]*>/g, "");

const limpiar = (v: unknown): unknown =>
  typeof v === "string" ? sinHtml(v)
    : Array.isArray(v) ? v.map(limpiar)
    : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, limpiar(x)]))
    : v;
export const limpiarPropuesta = <T>(p: T): T => limpiar(p) as T;
