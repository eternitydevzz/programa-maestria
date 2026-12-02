import type { Metadata } from "next";
import { Suspense } from "react";
import { PortadaD } from "@/components/ui/PortadaD";
import { TareasEquipo } from "@/components/tareas/TareasEquipo";
import { Zona } from "@/components/Zona";
import { exigirRol } from "@/lib/dal";
import { leerTareasEquipo } from "@/lib/datos/tareas";

export const metadata: Metadata = { title: "Tareas" };

// Panel → Tareas (mejora 15): crear tareas a mano (a todos o a un alumno) y revisar las que marcan los alumnos:
// aprobar, devolver, desmarcar o borrar. Admin y revisor (son los que leen perfiles por RLS).
async function Contenido() {
  await exigirRol("admin", "revisor");
  return <TareasEquipo {...await leerTareasEquipo()} />;
}

export default function PaginaTareasEquipo() {
  return (
    <>
      <PortadaD etiqueta="Panel" titulo="Tareas" texto="Pon tareas a los alumnos y revisa las que marcan como hechas." />
      <Zona nombre="tareas">
        <Suspense fallback={<p className="cargando">Cargando tareas…</p>}>
          <Contenido />
        </Suspense>
      </Zona>
    </>
  );
}
