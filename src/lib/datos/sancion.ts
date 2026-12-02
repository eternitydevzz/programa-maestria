// Sanción pendiente del alumno (Cristian, 2 dic): la lee el popup y la miran los otros popups para no salir a la vez.
import "server-only";
import { cache } from "react";
import { clienteServidor } from "@/lib/supabase/servidor";

export type Sancion = { id: string; motivo: "carreras"; puntos: number; partidas: number };

export const leerSancionPendiente = cache(async (alumnoId: string): Promise<Sancion | null> => {
  const { data } = await (await clienteServidor()).from("sanciones").select("id, motivo, puntos, partidas")
    .eq("alumno_id", alumnoId).is("vista_en", null).order("fecha").limit(1).maybeSingle();
  return (data as Sancion | null) ?? null;
});
