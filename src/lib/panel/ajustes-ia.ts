// Panel → Ajustes → Maestro, Simulador e IA (C3): lo que antes se cambiaba por SQL. Sin dependencias de servidor: se
// prueba con Vitest. Solo se aceptan modelos con precio en src/lib/ia/precios.ts (sin precio, el gasto saldría mal).
import { z } from "zod";
import { PRECIOS } from "@/lib/ia/precios";

export const MODELOS_IA = Object.keys(PRECIOS).filter((m) => m !== "simulador");
export const CLAVES_MODELO = ["ia_modelo_generar", "ia_modelo_maestro", "ia_modelo_simulador", "ia_modelo_prerevision"] as const;
export const CLAVES_IA = ["maestro_usos_dia", "maestro_umbral_texto", "simulador_llamadas_dia", ...CLAVES_MODELO] as const;
export type ClaveIA = (typeof CLAVES_IA)[number];

const usos = z.number().int("Pon un número entero").min(0, "No puede ser negativo").max(500, "Como mucho 500 al día");
const modelo = z.string().refine((m) => MODELOS_IA.includes(m), "Ese modelo no tiene precio en precios.ts");

export const esquemaAjustesIA = z.object({
  maestro_usos_dia: z.object({ membresia: usos, completo: usos }),
  maestro_umbral_texto: z.number().min(0, "El umbral va de 0 a 1").max(1, "El umbral va de 0 a 1"),
  simulador_llamadas_dia: usos,
  ia_modelo_generar: modelo,
  ia_modelo_maestro: modelo,
  ia_modelo_simulador: modelo,
  ia_modelo_prerevision: modelo,
});
export type AjustesIA = z.infer<typeof esquemaAjustesIA>;

// Nombre legible del modelo para el desplegable
export const nombreModelo = (m: string): string => m.replace(/^claude-/, "Claude ").replace(/-(\d+)-(\d+)$/, " $1.$2").replace(/^Claude (\w)/, (_, l: string) => `Claude ${l.toUpperCase()}`);
