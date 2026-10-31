import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelIA, type DatosIA } from "@/components/panel/PanelIA";
import { exigirRol } from "@/lib/dal";
import { simuladorConectado } from "@/lib/simulador/claude";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "IA" };

// Solo el admin (plan §8.6c). Todo sale de generaciones_ia por panel_ia() (migración 0802)
async function Contenido() {
  await exigirRol("admin");
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("panel_ia");
  if (error) throw new Error(`No se pudo leer el gasto de IA: ${error.message}`);
  return <PanelIA d={data as DatosIA} conectada={simuladorConectado()} />;
}

export default function PaginaIA() {
  return (
    <>
      <div className="titulo-sec primero">
        <div>
          <span className="mono">Panel</span>
          <h2>IA</h2>
        </div>
      </div>
      <Suspense fallback={<p className="cargando">Cargando el gasto de IA…</p>}>
        <Contenido />
      </Suspense>
    </>
  );
}
