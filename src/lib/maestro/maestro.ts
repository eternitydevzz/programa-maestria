// Maestro (Fase 6 · A3a, plan §5.8 y técnico §8.6): lo que no necesita base de datos ni clave, para probarlo con Vitest.
// El orden de cada pregunta (respuesta guardada → límite del día → IA) está en src/app/api/maestro/route.ts.
import { z } from "zod";
import type { Catalogo } from "@/lib/contenido/catalogo";

export const MAX_MENSAJES = 30;
export const MAX_CARACTERES = 4000;

export type Mensaje = { role: "user" | "assistant"; content: string };

// Lo que llega del navegador: solo turnos de texto, con límites, y el último del alumno
export function validarMensajes(cuerpo: unknown): Mensaje[] | null {
  const lista = (cuerpo as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(lista) || lista.length === 0 || lista.length > MAX_MENSAJES) return null;
  const limpios = lista.filter(
    (m): m is Mensaje =>
      (m?.role === "user" || m?.role === "assistant") && typeof m?.content === "string" && m.content.trim().length > 0 && m.content.length <= MAX_CARACTERES,
  );
  if (limpios.length !== lista.length || limpios.at(-1)?.role !== "user") return null;
  return limpios.map(({ role, content }) => ({ role, content }));
}

export type SistemaMapa = { nombre: string; nivel: string; tiempo: string; stack: string[]; descripcion: string };

// Mapa del programa de Supabase (el catálogo ya filtrado para ese alumno), sin fechas para que la caché del system
// prompt funcione. El Club no recibe el título de los episodios «solo completo» ni el detalle de los Sistemas (§8.6).
export function mapaDelPrograma(cat: Catalogo, plan: "membresia" | "completo" | null, sistemas: SistemaMapa[]): string {
  const club = plan === "membresia";
  const mods = cat.modulos.filter((m) => !m.es_bonus).map((m) => {
    const clases = cat.clases.filter((c) => c.modulo_id === m.id).map((c) =>
      club && c.solo_completo
        ? `  - Clase ${c.num}: (solo en el programa completo)`
        : `  - Clase ${c.num}: ${c.titulo}${c.activo ? ` → activo: ${c.activo}` : ""}${c.tipo === "recurso" ? " (recurso)" : ""}`,
    );
    return [`${m.codigo} · ${m.titulo}${m.fase !== null ? ` (Fase ${m.fase})` : ""}${clases.length ? "" : " (próximamente)"}`, ...clases].join("\n");
  });
  const bonus = cat.modulos.filter((m) => m.es_bonus).map((m) => `${m.codigo} · ${m.titulo} (Bonus)`);
  const sis = club
    ? ["Los Sistemas son del programa completo: si el alumno pregunta, dile que están en el programa completo."]
    : sistemas.map((s) => `- ${s.nombre} (${s.nivel}, ${s.tiempo}, ${s.stack.join(", ")}): ${s.descripcion}`);
  return [
    "MÓDULOS", ...mods, ...bonus, "",
    "SISTEMAS LISTOS PARA REPLICAR (sección Sistemas)", ...sis, "",
    "DIRECTOS SEMANALES (sección Calendario), siempre a las 7:00 PM:",
    "- Lunes: Consigue más clientes (captación)", "- Miércoles: Sesión técnica", "- Viernes: Preguntas y respuestas",
  ].join("\n");
}

// Respuesta guardada: el texto y, si va unida a una clase, dónde verlo (la pantalla cambia «M04» por el título del
// módulo con su enlace; el código no se ve)
export const textoGuardada = (respuesta: string, clase: { codigo: string; num: string } | null) =>
  clase ? `${respuesta}\n\nMás en ${clase.codigo} · Clase ${clase.num}.` : respuesta;

// Si Claude falla (error, corte a mitad o se niega), la ruta devuelve el uso y acaba la respuesta con este aviso;
// la pantalla lo reconoce al final para sumar el uso al contador (Cristian, 1 nov)
export const AVISO_USO_DEVUELTO = "No se te ha descontado el uso de IA de hoy.";
export const avisoUsoDevuelto = (motivo: string) => `\n\n${motivo} ${AVISO_USO_DEVUELTO}`;
export const usoDevuelto = (respuesta: string) => respuesta.trimEnd().endsWith(AVISO_USO_DEVUELTO);

// Objetivo del plan: 90 % resuelto sin IA (respuestas guardadas)
export const porcentajeSinIA = (c: { texto: number; total: number }): number | null => (c.total ? Math.round((c.texto / c.total) * 100) : null);

// Panel «Respuestas de Maestro»: pregunta, variantes (una por línea), respuesta, clase y publicar
export const esquemaRespuesta = z.object({
  pregunta: z.string().trim().min(3, "Escribe la pregunta.").max(300, "Pregunta: como mucho 300 caracteres."),
  variantes: z.string().max(3000).transform((t) => [...new Set(t.split("\n").map((l) => l.trim()).filter(Boolean))])
    .refine((v) => v.length <= 20, "Como mucho 20 variantes.").refine((v) => v.every((x) => x.length <= 300), "Cada variante: como mucho 300 caracteres."),
  respuesta: z.string().trim().min(1, "Escribe la respuesta.").max(4000, "Respuesta: como mucho 4.000 caracteres."),
  claseId: z.uuid().nullable(),
  publicada: z.boolean(),
});
export type FormRespuesta = z.input<typeof esquemaRespuesta>;
