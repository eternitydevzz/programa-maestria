import type { Metadata } from "next";
import { Suspense } from "react";
import { PortadaD } from "@/components/ui/PortadaD";
import { CanjesEquipo } from "@/components/oleada4/CanjesEquipo";
import { Zona } from "@/components/Zona";
import { exigirRol } from "@/lib/dal";
import { leerCanjesEquipo } from "@/lib/datos/oleada4";

export const metadata: Metadata = { title: "Canjes" };

async function Contenido() {
  await exigirRol("admin");
  return <CanjesEquipo canjes={await leerCanjesEquipo()} />;
}

export default function PaginaCanjesEquipo() {
  return (
    <>
      <PortadaD etiqueta="Panel" titulo="Canjes" texto="Aprueba los canjes de puntos (el alumno gana una estrella) o recházalos (vuelve su saldo)." />
      <Zona nombre="o4"><Suspense fallback={<p className="cargando">Cargando…</p>}><Contenido /></Suspense></Zona>
    </>
  );
}
