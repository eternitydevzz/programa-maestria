import type { Metadata } from "next";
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
      <div className="titulo-sec primero">
        <div>
          <span className="mono">Panel</span>
          <h2>Equipo</h2>
        </div>
      </div>
      <Suspense fallback={<p className="cargando">Cargando el equipo…</p>}>
        <Contenido />
      </Suspense>
    </>
  );
}
