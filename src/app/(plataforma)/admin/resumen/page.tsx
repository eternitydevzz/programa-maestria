import type { Metadata } from "next";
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
      <div className="titulo-sec primero">
        <div>
          <span className="mono">Panel</span>
          <h2>Resumen</h2>
        </div>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- es una descarga (Route Handler), no una página */}
        <a className="btn-sec" href="/api/export/alumnos">Exportar CSV</a>
      </div>
      <Suspense fallback={<p className="cargando">Cargando el resumen…</p>}>
        <Contenido />
      </Suspense>
    </>
  );
}
