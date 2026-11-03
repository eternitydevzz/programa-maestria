import type { Metadata } from "next";
import { PortadaD } from "@/components/ui/PortadaD";
import { Suspense } from "react";
import { Equipo } from "@/components/panel/Equipo";
import { exigirRol } from "@/lib/dal";
import { leerEquipo } from "@/lib/datos/panel";

export const metadata: Metadata = { title: "Equipo" };

// Solo el admin. El rol solo se cambia aquí (plan §8.2)
async function Contenido() {
  const yo = await exigirRol("admin");
  return <Equipo yo={yo.id} {...await leerEquipo()} />;
}

export default function PaginaEquipo() {
  return (
    <>
      <PortadaD etiqueta="Panel" titulo="Equipo" texto="Quién del equipo entra al panel y qué puede hacer." />
      <Suspense fallback={<p className="cargando">Cargando el equipo…</p>}>
        <Contenido />
      </Suspense>
    </>
  );
}
