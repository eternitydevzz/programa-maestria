import type { Metadata } from "next";
import { PortadaD } from "@/components/ui/PortadaD";
import { Suspense } from "react";
import { Anuncios } from "@/components/panel/Anuncios";
import { exigirRol } from "@/lib/dal";
import { leerAnuncios } from "@/lib/datos/panel";

export const metadata: Metadata = { title: "Anuncios" };

async function Contenido() {
  await exigirRol("admin");
  return <Anuncios lista={await leerAnuncios()} />;
}

export default function PaginaAnuncios() {
  return (
    <>
      <PortadaD etiqueta="Panel" titulo="Anuncios" texto="Los avisos que salen a los alumnos." />
      <Suspense fallback={<p className="cargando">Cargando anuncios…</p>}>
        <Contenido />
      </Suspense>
    </>
  );
}
