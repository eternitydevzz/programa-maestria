// «Ver como alumno» del equipo (Fase 3 · entrega 4, plan §8.4; Cristian, 30 oct): «Simular semana» (plan y semana N,
// sin tocar datos) y «Ver borradores». Se guarda en una cookie solo del equipo. Sin base de datos: se prueba con Vitest.
// La regla es la misma que modulo_abierto() en la base de datos, con una fecha de alta simulada = hoy: la semana N
// cae en hoy + (N−1) semanas, y un módulo con fecha fija se abre si esa fecha ya llegó en la fecha simulada.
import { z } from "zod";
import type { Catalogo } from "./catalogo";

export const COOKIE_SIMULAR = "cm_simular";

export const esquemaSimulacion = z.object({
  plan: z.enum(["membresia", "completo"]),
  semana: z.number().int().min(1).max(60),
  borradores: z.boolean(),
});
export type Simulacion = z.infer<typeof esquemaSimulacion>;

export function leerSimulacion(valor: string | undefined): Simulacion | null {
  if (!valor) return null;
  try {
    return esquemaSimulacion.safeParse(JSON.parse(valor)).data ?? null;
  } catch {
    return null;
  }
}

// Fechas como texto AAAA-MM-DD (sin horas: «el día» es el del alumno)
export function fechaMas(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export const hoySimulado = (hoy: string, s: Simulacion) => fechaMas(hoy, (s.semana - 1) * 7);

export type DripModulo = { es_bonus: boolean; proximamente?: boolean; drip_membresia_semana: number; drip_completo_semana: number; desbloqueo_fecha: string | null };

export function aperturaSimulada(m: DripModulo, s: Simulacion, hoy: string): { abierto: boolean; abre: string | null } {
  if (m.proximamente) return { abierto: false, abre: null };
  if (m.es_bonus) return { abierto: true, abre: null };
  if (m.desbloqueo_fecha) return { abierto: hoySimulado(hoy, s) >= m.desbloqueo_fecha, abre: m.desbloqueo_fecha };
  const semana = s.plan === "membresia" ? m.drip_membresia_semana : m.drip_completo_semana;
  return { abierto: s.semana >= semana, abre: fechaMas(hoy, (semana - 1) * 7) };
}

// Lo que vería un alumno de ese plan (filtrarCatalogo); con «Ver borradores», también lo que está en borrador.
// Lo oculto nunca: un alumno no lo ve ni cuando se publique.
export function catalogoSimulado(cat: Catalogo, s: Simulacion): Catalogo {
  const vale = (estado: string) => estado === "publicada" || (s.borradores && estado === "borrador");
  const modulos = cat.modulos.filter((m) => vale(m.estado) && !m.oculto && (s.plan === "membresia" ? m.en_membresia : m.en_completo));
  const ids = new Set(modulos.map((m) => m.id));
  return { modulos, clases: cat.clases.filter((c) => vale(c.estado) && ids.has(c.modulo_id)) };
}
