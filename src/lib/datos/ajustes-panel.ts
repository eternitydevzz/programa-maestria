// Panel → Ajustes (plan §8.8): lo que leen las secciones del admin y el popup de subir de plan. Con la clave de servicio
// solo para el popup (el alumno no lee ajustes; es un texto público de marketing, sin datos personales).
import "server-only";
import { CONFIG_POR_DEFECTO, type ConfigDirectos } from "@/lib/directos/horario";
import { popupConDefecto, type PopupSubirPlan, type Puntos } from "@/lib/panel/ajustes-panel";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function leerPopupSubirPlan(): Promise<PopupSubirPlan> {
  const { data } = await clienteAdmin().from("ajustes").select("valor").eq("clave", "popup_subir_plan").maybeSingle();
  return popupConDefecto(data?.valor);
}

export type AjustesPanel = {
  precios: { prueba: Record<string, string | null>; real: Record<string, string | null> };
  duracion: number;
  puntos: Puntos;
  directos: ConfigDirectos & { enlace_sala: string | null };
  popup: PopupSubirPlan;
};

const PUNTOS_POR_DEFECTO: Puntos = { clase: 10, modulo: 50, entregable_enviado: 20, entregable_aprobado: 30, directo: 20, comentario: 10, publicacion: 10, test: 50 };

// Con la sesión del admin (RLS «equipo lee ajustes»); si falta una clave, sale el valor del plan
export async function leerAjustesPanel(): Promise<AjustesPanel> {
  const supabase = await clienteServidor();
  const { data } = await supabase.from("ajustes").select("clave, valor").in("clave", ["precios", "duracion_completo_meses", "puntos", "directos", "popup_subir_plan"]);
  const v = new Map((data ?? []).map((a) => [a.clave as string, a.valor as unknown]));
  const precios = (v.get("precios") ?? {}) as Partial<AjustesPanel["precios"]>;
  return {
    precios: { prueba: precios.prueba ?? {}, real: precios.real ?? {} },
    duracion: Number(v.get("duracion_completo_meses") ?? 6),
    puntos: { ...PUNTOS_POR_DEFECTO, ...((v.get("puntos") ?? {}) as Partial<Puntos>) },
    directos: { ...CONFIG_POR_DEFECTO, enlace_sala: null, ...((v.get("directos") ?? {}) as Partial<AjustesPanel["directos"]>) },
    popup: popupConDefecto(v.get("popup_subir_plan")),
  };
}
