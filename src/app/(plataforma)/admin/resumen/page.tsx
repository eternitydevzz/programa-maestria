import type { Metadata } from "next";
import { PortadaD } from "@/components/ui/PortadaD";
import { Suspense } from "react";
import { Resumen } from "@/components/panel/Resumen";
import { exigirRol } from "@/lib/dal";
import { leerResumen } from "@/lib/datos/panel";

export const metadata: Metadata = { title: "Resumen" };

// Solo el admin (Cristian, 31 oct). Lo de cada petición, sin caché (técnico §6)
async function Contenido() {
  await exigirRol("admin");
  return <Resumen {...await leerResumen()} />;
}

export default function PaginaResumen() {
  return (
    <>
      <PortadaD etiqueta="Panel" titulo="Resumen" texto="Cómo va el programa de un vistazo." derecha={
        <>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- es una descarga (Route Handler), no una página */}
          <a className="btn-sec" href="/api/export/alumnos">Exportar CSV</a>
        </>
      } />
      <Suspense fallback={<p className="cargando">Cargando el resumen…</p>}>
        <Contenido />
      </Suspense>
    </>
  );
}
