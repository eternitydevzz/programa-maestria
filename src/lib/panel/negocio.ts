// Cifras de dinero del Resumen (plan §8.1, como el backoffice del club): MRR, cancelaciones programadas y tasa de bajas.
// Se calculan con las suscripciones (el admin las lee por RLS). Sin dependencias de servidor: se prueba con Vitest.
import { esOpcion, OPCIONES } from "@/lib/pagos/precios";

export type FilaSuscripcion = {
  plan: "membresia" | "completo";
  opcion: string;
  periodo: "mensual" | "anual" | "plazos" | "unico";
  estado: string;
  importe_centimos: number | null;
  cancela_al_final: boolean;   // perfiles.estado = 'cancela_al_final'
};

const COBRANDO = new Set(["active", "past_due", "trialing"]);

// Lo que entra al mes por una suscripción del Club (el anual, repartido en 12). El completo (único o a plazos) no es
// recurrente: no cuenta en el MRR
export function alMes(s: FilaSuscripcion): number {
  if (s.plan !== "membresia" || !COBRANDO.has(s.estado)) return 0;
  const centimos = s.importe_centimos ?? (esOpcion(s.opcion) ? OPCIONES[s.opcion].centimos : 0);
  if (s.periodo === "mensual") return centimos / 100;
  if (s.periodo === "anual") return centimos / 100 / 12;
  return 0;
}

export function negocio(subs: FilaSuscripcion[]): { mrr: number; clubPagando: number; cancelanAlMes: number; cancelan: number } {
  const club = subs.filter((s) => alMes(s) > 0);
  const cancelan = club.filter((s) => s.cancela_al_final);
  return {
    mrr: Math.round(club.reduce((t, s) => t + alMes(s), 0)),
    clubPagando: club.length,
    cancelanAlMes: Math.round(cancelan.reduce((t, s) => t + alMes(s), 0)),
    cancelan: cancelan.length,
  };
}

// Bajas del mes frente a los que había (los que tienen acceso hoy más los que se fueron)
export function tasaBajas(bajas: number, conAcceso: number): number {
  const base = conAcceso + bajas;
  return base === 0 ? 0 : Math.round((1000 * bajas) / base) / 10;
}

const formato = new Intl.NumberFormat("es-ES", { useGrouping: "always" });
export const dolaresPanel = (n: number): string => `$${formato.format(Math.round(n))}`;
