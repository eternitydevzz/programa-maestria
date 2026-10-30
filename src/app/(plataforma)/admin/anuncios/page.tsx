import type { Metadata } from "next";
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
      <div className="titulo-sec primero">
        <div>
          <span className="mono">Panel</span>
          <h2>Anuncios</h2>
        </div>
      </div>
      <Suspense fallback={<p className="cargando">Cargando anuncios…</p>}>
        <Contenido />
      </Suspense>
    </>
  );
}
