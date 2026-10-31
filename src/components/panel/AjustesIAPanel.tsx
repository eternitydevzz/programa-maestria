// Panel → Ajustes → Maestro, Simulador e IA (C3), con sus valores actuales. Solo admin. Lo coloca el director en
// admin/ajustes. Si falta una clave en ajustes, sale con el valor del plan (2/10 usos, 0,45, 5 llamadas, Sonnet 5.5).
import { exigirRol } from "@/lib/dal";
import { CLAVES_IA, type AjustesIA } from "@/lib/panel/ajustes-ia";
import { clienteServidor } from "@/lib/supabase/servidor";
import { AjustesIAForm } from "./AjustesIA";

const POR_DEFECTO: AjustesIA = {
  maestro_usos_dia: { membresia: 2, completo: 10 },
  maestro_umbral_texto: 0.45,
  simulador_llamadas_dia: 5,
  ia_modelo_generar: "claude-sonnet-5-5",
  ia_modelo_maestro: "claude-sonnet-5-5",
  ia_modelo_simulador: "claude-sonnet-5-5",
  ia_modelo_prerevision: "claude-sonnet-5-5",
};

export async function AjustesIAPanel() {
  await exigirRol("admin");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("ajustes").select("clave, valor").in("clave", [...CLAVES_IA]);
  const guardados = Object.fromEntries((data ?? []).map((a) => [a.clave, a.valor]));
  return <AjustesIAForm inicial={{ ...POR_DEFECTO, ...guardados } as AjustesIA} />;
}
