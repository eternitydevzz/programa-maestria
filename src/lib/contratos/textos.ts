// Textos del contrato que firma el alumno dentro de la app (pieza 2 del plan del 27 nov). Sin dependencias: se prueba con
// Vitest. Los textos de cada programa están en textos/ (generados desde el PDF con los cambios v2).
import { CLAUSULAS_GRUPAL, SECCIONES_GRUPAL, TITULO_GRUPAL } from "./textos/grupal";
import { CLAUSULAS_VIP, SECCIONES_VIP, TITULO_VIP } from "./textos/vip";
import { CLAUSULAS_CLUB, SECCIONES_CLUB, TITULO_CLUB } from "./textos/club";

export type Programa = "grupal" | "vip" | "club";
export type Clausula = { num: string; titulo: string; texto: string };
export type Seccion = { num: string; titulo: string };
export type TextoContrato = { programa: Programa; version: string; titulo: string; secciones: Seccion[]; clausulas: Clausula[] };

// Cambiar cualquier texto = versión nueva: quien firmó la anterior la conserva y se le pide firmar la nueva
export const VERSION_CONTRATO = "v3-2026-12";   // 1 dic: contrato del Club y 6.5 con el DNI (5b): firman todos otra vez

const TEXTOS: Record<Programa, Omit<TextoContrato, "programa" | "version">> = {
  grupal: { titulo: TITULO_GRUPAL, secciones: SECCIONES_GRUPAL, clausulas: CLAUSULAS_GRUPAL },
  vip: { titulo: TITULO_VIP, secciones: SECCIONES_VIP, clausulas: CLAUSULAS_VIP },
  club: { titulo: TITULO_CLUB, secciones: SECCIONES_CLUB, clausulas: CLAUSULAS_CLUB },
};

// Cómo se llama cada programa en la pantalla, el PDF y los emails
export const nombrePrograma = (p: Programa): string => ({ grupal: "Grupal", vip: "VIP", club: "Club" })[p];

export function textoContrato(p: Programa): TextoContrato {
  return { programa: p, version: VERSION_CONTRATO, ...TEXTOS[p] };
}

// El texto exacto que se firma (su SHA-256 se guarda con la firma): título, secciones con sus cláusulas y versión
export function textoPlano(t: TextoContrato): string {
  const partes = [t.titulo];
  for (const s of t.secciones) {
    partes.push(`${s.num}. ${s.titulo}`);
    for (const c of t.clausulas.filter((x) => x.num.split(".")[0] === s.num)) partes.push(`${c.num} ${c.titulo}. ${c.texto}`);
  }
  partes.push(`Código Maestria · ${nombrePrograma(t.programa)} · ${t.version}`);
  return partes.join("\n\n");
}
