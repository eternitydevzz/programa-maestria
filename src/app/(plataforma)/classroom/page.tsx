import type { Metadata } from "next";
import { Suspense } from "react";
import { Modulos } from "@/components/classroom/Modulos";
import { agruparFases, leerPrograma } from "@/lib/datos";

export const metadata: Metadata = { title: "Classroom" };

async function Contenido() {
  const { modulos, bonus } = await leerPrograma();
  return <Modulos fases={agruparFases(modulos)} bonus={bonus} />;
}

export default function Classroom() {
  return (
    <Suspense fallback={<p className="cargando">Cargando módulos…</p>}>
      <Contenido />
    </Suspense>
  );
}
