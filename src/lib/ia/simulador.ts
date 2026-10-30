// Simulador de «Generar con IA» (decidido el 30 oct): sin ANTHROPIC_API_KEY, contenido de ejemplo hecho con las frases
// de la transcripción, coste 0. Sirve para probar de punta a punta (diferencias, aceptar, gasto en el panel) sin gastar.
// Siempre da lo mismo para la misma entrada. Sin dependencias de servidor: se prueba con Vitest.
import { generacionValida, type Generacion } from "./esquemas";

const cortar = (texto: string, max: number) => (texto.length > max ? `${texto.slice(0, max - 1).trimEnd()}…` : texto);

function frasesDe(transcripcion: string): string[] {
  const frases = transcripcion.replace(/\s+/g, " ").split(/(?<=[.!?])\s+/).map((f) => f.trim()).filter((f) => f.length >= 20);
  return frases.length ? frases : [cortar(transcripcion.replace(/\s+/g, " ").trim(), 300)];
}

export function simularGeneracion(titulo: string, transcripcion: string): Generacion {
  const frases = frasesDe(transcripcion);
  const pasos = frases.slice(0, 5).map((f) => cortar(f, 300));
  const clave = frases.slice(0, 3).map((f, i) => ({ id: `p${i + 1}`, titulo: cortar(f, 80), tipo: "paso" as const }));
  const nodos = [{ id: "inicio", titulo: cortar(titulo, 80), tipo: "inicio" as const }, ...clave, { id: "fin", titulo: "Tarea hecha", tipo: "fin" as const }];
  const resumen = `[Ejemplo del simulador] ${frases.slice(0, 3).join(" ")}`;

  return generacionValida.parse({
    resumen: cortar(resumen, 4000),
    tu_tarea: cortar(`[Ejemplo del simulador] Aplica lo visto en «${titulo}»: ${frases[0]}`, 4000),
    checklist: pasos,
    rubrica: [`Explica con tus palabras la idea principal de «${cortar(titulo, 200)}».`, "Muestra el resultado de tu tarea.", "Cuenta qué cambiarías la próxima vez."],
    prompts: [{ titulo: cortar(`Repasar «${titulo}»`, 100), texto: `Actúa como mi profesor. Hazme 3 preguntas para comprobar que entendí esto:\n\n${cortar(resumen, 7800)}` }],
    diagrama: { nodos, flechas: nodos.slice(1).map((n, i) => ({ de: nodos[i].id, a: n.id })) },
    faq: [
      { pregunta: cortar(`¿De qué trata «${titulo}»?`, 300), respuesta: cortar(frases.slice(0, 2).join(" "), 2000) },
      { pregunta: "¿Qué tengo que hacer al terminar la clase?", respuesta: cortar(`La tarea: ${frases[0]}`, 2000) },
    ],
  });
}
