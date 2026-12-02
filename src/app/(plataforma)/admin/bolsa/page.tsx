import type { Metadata } from "next";
import { Suspense } from "react";
import { PortadaD } from "@/components/ui/PortadaD";
import { BolsaEquipo } from "@/components/oleada4/BolsaEquipo";
import { Zona } from "@/components/Zona";
import { exigirRol } from "@/lib/dal";
import { leerBolsaEquipo } from "@/lib/datos/oleada4";

export const metadata: Metadata = { title: "Bolsa" };

async function Contenido() {
  await exigirRol("admin", "revisor");
  return <BolsaEquipo {...await leerBolsaEquipo()} />;
}

export default function PaginaBolsaEquipo() {
  return (
    <>
      <PortadaD etiqueta="Panel" titulo="Bolsa de trabajo" texto="Publica ofertas con fases (suman 800 puntos) y aprueba las fases que marcan los alumnos." />
      <Zona nombre="o4"><Suspense fallback={<p className="cargando">Cargando…</p>}><Contenido /></Suspense></Zona>
    </>
  );
}
