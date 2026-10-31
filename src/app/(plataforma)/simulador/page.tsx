import type { Metadata } from "next";
import { Suspense } from "react";
import { SoloCompleto } from "@/components/planes/SoloCompleto";
import { Simulador, type Llamada } from "@/components/simulador/Simulador";
import { esClub, exigirSesion } from "@/lib/dal";
import { simuladorConectado } from "@/lib/simulador/claude";
import type { Escenario, Evaluacion, Objetivo } from "@/lib/simulador/reglas";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Simulador de ventas" };

// Solo programa completo (§2.1): el Club ve el candado también por la URL (y la API le dice que no)
async function Contenido() {
  const yo = await exigirSesion("/simulador");
  if (esClub(yo)) {
    return <SoloCompleto que="El Simulador de ventas" titulo="El Simulador está en el programa completo" texto="5 llamadas al día con dueños de negocio de EE. UU. simulados, y una evaluación en español después de cada una." />;
  }
  const supabase = await clienteServidor();
  const [esc, restantes, hist] = await Promise.all([
    supabase.from("simulador_escenarios").select("id, nombre, negocio, ciudad, dificultad, textos").eq("activo", true).order("orden"),
    supabase.rpc("llamadas_restantes"),
    supabase.from("simulador_llamadas").select("id, objetivo, fecha, evaluacion, simulador_escenarios(nombre, ciudad)").eq("alumno_id", yo.id).order("fecha", { ascending: false }).limit(20),
  ]);
  type H = { id: string; objetivo: Objetivo; fecha: string; evaluacion: Evaluacion | null; simulador_escenarios: { nombre: string; ciudad: string | null } | null };
  const historial: Llamada[] = ((hist.data ?? []) as unknown as H[]).map((h) => ({
    id: h.id, objetivo: h.objetivo, fecha: h.fecha, escenario: h.simulador_escenarios?.nombre ?? "—", ciudad: h.simulador_escenarios?.ciudad ?? null,
    puntuacion: h.evaluacion?.puntuacion ?? null, evaluacion: h.evaluacion,
  }));
  return (
    <Simulador
      escenarios={(esc.data ?? []) as Escenario[]}
      restantes={(restantes.data as { limite: number; usadas: number } | null) ?? { limite: 5, usadas: 0 }}
      historial={historial}
      conectado={simuladorConectado()}
    />
  );
}

export default function PaginaSimulador() {
  return (
    <>
      <div className="titulo-sec primero">
        <div>
          <span className="mono">Herramientas IA</span>
          <h2>Simulador de ventas</h2>
          <p className="sub-sim">Practica diagnóstico y cierre en inglés con un dueño de negocio de EE. UU. simulado. Al terminar, te llega una evaluación con mejoras concretas.</p>
        </div>
      </div>
      <Suspense fallback={<p className="cargando">Cargando el Simulador…</p>}>
        <Contenido />
      </Suspense>
    </>
  );
}
