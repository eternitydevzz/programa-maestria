// Entregable de una clase (Fase 4): lo coloca el director en VistaClase, debajo de la rúbrica (contrato 1, técnico §2.1).
// Solo programa completo: en el Club y en el equipo no pinta nada (el Club ve «Tu tarea» sin entregable, decisión 12).
import { usuarioActual, esClub, tieneAcceso } from "@/lib/dal";
import { leerMisEntregables } from "@/lib/datos/entregables";
import { clienteServidor } from "@/lib/supabase/servidor";
import { FormEntregable } from "./FormEntregable";

export async function Entregable({ claseId }: { claseId: string }) {
  const yo = await usuarioActual();
  if (!yo || yo.rol !== "alumno" || esClub(yo) || !tieneAcceso(yo)) return null;
  const supabase = await clienteServidor();
  const [historial, reglas] = await Promise.all([leerMisEntregables(yo.id, claseId), supabase.rpc("reglas_puntos")]);
  const puntos = (reglas.data ?? {}) as { entregable_enviado?: number; entregable_aprobado?: number };
  return <FormEntregable claseId={claseId} historial={historial} puntosEnviar={puntos.entregable_enviado ?? 0} puntosAprobar={puntos.entregable_aprobado ?? 0} />;
}
