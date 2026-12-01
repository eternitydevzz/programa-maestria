// Qué paso de «Antes de empezar» le falta a alguien (pieza 2, 27 nov). Sin dependencias: se prueba con Vitest.
// Completo (Grupal o VIP): datos → contrato → agencia. Club: datos → agencia (no firma). El equipo no pasa por aquí.
// Si cambió el programa (lo corrige el equipo) o la versión del contrato, se vuelve a firmar.
import { z } from "zod";
import type { Programa } from "@/lib/contratos/textos";

// Panel: el equipo corrige Grupal ↔ VIP (Jose, 27 nov). Si el contrato vigente es del otro programa, deja de valer
export const esquemaCorregirPrograma = z.object({ alumno: z.uuid(), programa: z.enum(["grupal", "vip"]) });
export const trasCorregirPrograma = (nuevo: Programa, vigente: { programa: Programa } | null): { desactivarContrato: boolean } =>
  ({ desactivarContrato: Boolean(vigente && vigente.programa !== nuevo) });

export type Paso = "datos" | "contrato" | "agencia";
export type FilaOnboarding = {
  programa: Programa | null; datos_en: string | null; agencia_vista_en: string | null;
  contrato_aplazado?: boolean;   // Cristian (1 dic): el equipo le deja entrar sin firmar, por ahora
};
export type FilaOnboardingCompleta = FilaOnboarding & {
  nombre_completo: string; whatsapp: string | null; pais: string | null; direccion: string | null; ciudad: string | null;
  region: string | null; codigo_postal: string | null; compra_como: "persona" | "empresa"; empresa_nombre: string | null;
  empresa_cargo: string | null; mayor_edad: boolean; forma_pago: "unico" | "plazos" | null;
};
export type FilaContrato = { programa: Programa; version: string; vigente: boolean };
type Quien = { rol: "alumno" | "editor" | "revisor" | "admin"; plan: "membresia" | "completo" | null };

export const firmaContrato = (q: Quien): boolean => q.rol === "alumno" && q.plan === "completo";
// Los datos del paso 1 (con el programa) solo se guardan mientras ese es el paso pendiente: después, el programa lo
// corrige el equipo (corregirPrograma). Revisión final del 28 nov: sin esto, quien ya firmó podía cambiarse de VIP a Grupal.
export const datosEditables = (paso: Paso | null): boolean => paso === "datos";

export function pasoPendiente(q: Quien, o: FilaOnboarding | null, c: FilaContrato | null, version: string): Paso | null {
  if (q.rol !== "alumno") return null;
  if (!o?.datos_en) return "datos";
  if (firmaContrato(q)) {
    if (!o.programa) return "datos";
    const alDia = c?.vigente && c.programa === o.programa && c.version === version;
    if (!alDia && !o.contrato_aplazado) return "contrato";
  }
  return o.agencia_vista_en ? null : "agencia";
}
