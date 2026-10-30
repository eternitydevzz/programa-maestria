// Editor de clase por pestañas (Fase 3 · entrega 2): qué se puede guardar y con qué límites. Sin dependencias de
// servidor: lo usan las acciones (src/lib/acciones/editor-clase.ts) y se prueba con Vitest. La forma del contenido es
// la misma que lee la página de la clase (src/lib/clase/contenido.ts).
import { z } from "zod";
import { esquemaDiagrama, esquemaPaso, esquemaPrompt } from "@/lib/clase/contenido";

// Texto opcional: vacío o solo espacios = null (el bloque no sale en la clase)
const textoOpcional = (max: number, que: string) =>
  z.string().max(max, `${que}: como mucho ${max.toLocaleString("es-ES")} caracteres.`).nullable()
    .transform((v) => (v && v.trim() ? v.trim() : null));

// Las flechas solo pueden unir nodos que existen, y cada nodo lleva un id distinto
export const diagramaValido = esquemaDiagrama.superRefine((d, ctx) => {
  const ids = new Set(d.nodos.map((n) => n.id));
  if (ids.size !== d.nodos.length) ctx.addIssue({ code: "custom", message: "Diagrama: hay dos recuadros con el mismo id." });
  for (const f of d.flechas)
    if (!ids.has(f.de) || !ids.has(f.a)) ctx.addIssue({ code: "custom", message: "Diagrama: una flecha apunta a un recuadro que no existe." });
});

export const esquemaCambiosContenido = z.object({
  // ID del vídeo en Bunny Stream. ⚠️ El formato exacto se comprueba en la Fase C con la cuenta; de momento letras, cifras y guiones
  bunny_video_id: z.string().trim().max(64).nullable()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^[A-Za-z0-9-]{8,64}$/.test(v), "El ID de Bunny solo lleva letras, cifras y guiones."),
  resumen: textoOpcional(4000, "Resumen"),
  transcripcion: textoOpcional(300_000, "Transcripción"),
  tu_tarea: textoOpcional(4000, "Tu tarea"),
  checklist: z.array(esquemaPaso).max(30, "Checklist: como mucho 30 pasos."),
  rubrica: z.array(z.string().trim().min(1).max(300)).max(20, "Rúbrica: como mucho 20 criterios."),
  prompts: z.array(esquemaPrompt).max(20, "Como mucho 20 prompts."),
  diagrama: diagramaValido.nullable(),
}).partial().strict();
export type CambiosContenido = z.input<typeof esquemaCambiosContenido>;

export const ESTADOS_PRODUCCION = ["pendiente", "en_guion", "agendada", "grabada", "en_edicion", "publicada"] as const;
export const NOMBRE_ESTADO: Record<(typeof ESTADOS_PRODUCCION)[number], string> = {
  pendiente: "Pendiente", en_guion: "En guion", agendada: "Agendada", grabada: "Grabada", en_edicion: "En edición", publicada: "Publicada",
};

export const esquemaDatosClase = z.object({
  soloCompleto: z.boolean(),
  estadoProduccion: z.enum(ESTADOS_PRODUCCION),
  tipo: z.enum(["grabada", "recurso", "en_vivo"]),
  activo: textoOpcional(200, "Activo"),
  duracion: z.number().int().min(1, "La duración va en minutos (1 o más).").max(600, "Como mucho 600 minutos.").nullable(),
  publicada: z.boolean(),
}).partial().strict();
export type CambiosDatosClase = z.input<typeof esquemaDatosClase>;

// Skills: el formato decide qué hace falta (SKILL.md, texto para pegar o los dos)
export const esquemaSkill = z.object({
  id: z.uuid().optional(),
  nombre: z.string().trim().min(2, "La skill necesita un nombre.").max(80),
  descripcion: textoOpcional(400, "Descripción de la skill"),
  formato: z.enum(["skill_md", "texto", "ambos"]),
  skill_md: textoOpcional(50_000, "SKILL.md"),
  texto_pegar: textoOpcional(20_000, "Texto para pegar"),
}).superRefine((s, ctx) => {
  if (s.formato !== "texto" && !s.skill_md) ctx.addIssue({ code: "custom", message: `«${s.nombre}»: falta el SKILL.md.` });
  if (s.formato !== "skill_md" && !s.texto_pegar) ctx.addIssue({ code: "custom", message: `«${s.nombre}»: falta el texto para pegar.` });
});
export type SkillEditor = z.input<typeof esquemaSkill>;

// Archivos: hasta 50 MB (el límite del bucket archivos-clase). La ruta va por el id de la clase, no por su número,
// porque el número cambia al reordenar.
export const MAX_ARCHIVO = 52_428_800;
export const esquemaArchivo = z.object({
  nombre: z.string().trim().min(1).max(120),
  tipo: z.string().trim().max(120),
  tamano: z.number().int().min(1, "El archivo está vacío.").max(MAX_ARCHIVO, "El archivo pasa de 50 MB."),
});
export function nombreSeguro(nombre: string): string {
  const limpio = nombre.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9._-]+/g, "-").replace(/-+/g, "-").replace(/^[-.]+/, "");
  return (limpio || "archivo").slice(-80);
}
export const rutaArchivo = (claseId: string, aleatorio: string, nombre: string) => `clase/${claseId}/${aleatorio}-${nombreSeguro(nombre)}`;

// Rúbrica y checklist se editan como texto: una línea por criterio o paso
export const lineas = (texto: string) => texto.split("\n").map((l) => l.trim()).filter(Boolean);
