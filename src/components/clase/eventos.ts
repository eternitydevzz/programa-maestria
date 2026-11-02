// Los botones «Editar» de cada pestaña de la clase (VistaClase) abren el editor del equipo (AdminClase) justo en esa
// parte. Va aparte para que VistaClase, que ven los alumnos, no cargue el editor del panel.
import type { Pestana } from "@/components/panel/contenido/EditorClase";

export const EVENTO_EDITAR = "editar-clase";
export function abrirEditorEn(pestana: Pestana) {
  dispatchEvent(new CustomEvent<Pestana>(EVENTO_EDITAR, { detail: pestana }));
}
