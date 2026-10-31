import type { Metadata } from "next";
import { Suspense } from "react";
import { SimuladorPanel, type FilaEscenario } from "@/components/panel/SimuladorPanel";
import { exigirRol } from "@/lib/dal";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Simulador" };

// Solo el admin (plan §8.6d). El gasto de la IA del Simulador, por herramienta y por alumno, sale en Panel → IA (A4)
async function Contenido() {
  await exigirRol("admin");
  const supabase = await clienteServidor();
  const [esc, ll] = await Promise.all([
    supabase.from("simulador_escenarios").select("id, nombre, negocio, ciudad, dificultad, textos, revisado, activo").order("orden"),
    supabase.from("simulador_llamadas").select("escenario_id"),
  ]);
  const cuenta = new Map<string, number>();
  for (const x of ll.data ?? []) cuenta.set(x.escenario_id as string, (cuenta.get(x.escenario_id as string) ?? 0) + 1);
  return <SimuladorPanel lista={(esc.data ?? []) as FilaEscenario[]} llamadas={[...cuenta].map(([escenario_id, n]) => ({ escenario_id, n }))} />;
}

export default function PaginaSimuladorPanel() {
  return (
    <>
      <div className="titulo-sec primero">
        <div>
          <span className="mono">Panel</span>
          <h2>Simulador</h2>
        </div>
      </div>
      <Suspense fallback={<p className="cargando">Cargando los escenarios…</p>}>
        <Contenido />
      </Suspense>
    </>
  );
}
