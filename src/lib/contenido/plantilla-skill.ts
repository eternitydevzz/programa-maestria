// Plantilla creadora de skills (Fase 3 · entrega 3; Cristian, 30 oct: se rellena a mano, la IA no la propone). Con
// unos pocos campos escribe el SKILL.md (cabecera name/description, como las skills de Claude) y el texto para pegar.
// Sin dependencias de servidor: se prueba con Vitest.
import { z } from "zod";
import { lineas, type SkillEditor } from "./editor";

export const esquemaPlantilla = z.object({
  nombre: z.string().trim().min(2, "La skill necesita un nombre.").max(80, "Nombre: como mucho 80 caracteres."),
  paraQue: z.string().trim().min(5, "Escribe para qué sirve la skill.").max(200, "Para qué sirve: como mucho 200 caracteres."),
  cuando: z.string().trim().min(3, "Escribe cuándo se usa.").max(150, "Cuándo usarla: como mucho 150 caracteres."),
  pasos: z.string().max(6000).transform(lineas)
    .refine((p) => p.length > 0, "Escribe al menos un paso.").refine((p) => p.length <= 30, "Como mucho 30 pasos."),
  ejemplo: z.string().trim().max(2000, "Ejemplo: como mucho 2.000 caracteres."),
});
export type DatosPlantilla = z.input<typeof esquemaPlantilla>;

// Nombre de la skill: minúsculas, sin tildes, palabras unidas con guiones (como relink-youtube)
export function nombreSkill(nombre: string): string {
  const s = nombre.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64).replace(/-+$/, "");
  return s || "skill";
}

const sinPunto = (t: string) => t.replace(/\s+/g, " ").trim().replace(/[.。]+$/, "");

// La cabecera es YAML: si el texto lleva «: », « #» o empieza por un signo especial, va entre comillas (JSON vale como YAML)
const valorYaml = (t: string) => (/:\s|\s#|^[\s"'[\]{}>|*&!%@`,?-]/.test(t) ? JSON.stringify(t) : t);

export function crearDesdePlantilla(entrada: DatosPlantilla): SkillEditor & { descripcion: string; skill_md: string; texto_pegar: string } {
  const d = esquemaPlantilla.parse(entrada);
  const paraQue = sinPunto(d.paraQue);
  const cuando = sinPunto(d.cuando);
  const descripcion = `${paraQue}. Úsala siempre que ${cuando}.`;
  const pasos = d.pasos.map((p, i) => `${i + 1}. ${p}`).join("\n");
  const ejemplo = d.ejemplo ? `\n\n## Ejemplo\n\n${d.ejemplo}` : "";

  const skill_md = `---\nname: ${nombreSkill(d.nombre)}\ndescription: ${valorYaml(descripcion)}\n---\n\n# ${d.nombre}\n\n${paraQue}.\n\n## Cuándo usarla\n\nÚsala siempre que ${cuando}.\n\n## Pasos\n\n${pasos}${ejemplo}\n`;
  const texto_pegar = `Quiero que me ayudes con esto: ${paraQue}.\n\nSigue estos pasos:\n${pasos}${d.ejemplo ? `\n\nEjemplo:\n${d.ejemplo}` : ""}`;
  return { nombre: d.nombre, descripcion, formato: "ambos", skill_md, texto_pegar };
}
