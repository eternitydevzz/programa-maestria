// El nivel del alumno tal y como lo enseñan la tarjeta del Classroom, el Inicio y el popup «Subir de nivel». Por debajo de
// 300 puntos la base de datos no da nivel: se enseña «Curioso» / «Curiosa», el nivel de entrada (Cristian, 2 nov).
import type { NivelResumen } from "@/components/classroom/SubirNivel";
import type { MiNivel } from "@/lib/ranking";
import { nombreCurioso, type ClaveNivel } from "./insignias";

export function resumenNivel(n: Pick<MiNivel, "nivel" | "nombre" | "puntos" | "siguiente" | "siguiente_puntos" | "faltan_puntos"> | null, femenino: boolean): NivelResumen {
  if (!n) return null;
  return { clave: (n.nivel as ClaveNivel | null) ?? "curioso", nombre: n.nombre ?? nombreCurioso(femenino), puntos: n.puntos, siguiente: n.siguiente, siguientePuntos: n.siguiente_puntos, faltan: n.faltan_puntos };
}

// Porcentaje hacia el siguiente nivel (100 en el nivel máximo)
export const progresoNivel = (n: NonNullable<NivelResumen>) => (n.siguientePuntos ? Math.min(100, Math.round((n.puntos / n.siguientePuntos) * 100)) : 100);
