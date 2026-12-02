import type { Metadata } from "next";
import { Suspense } from "react";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { MisTareas } from "@/components/tareas/MisTareas";
import { exigirSesion } from "@/lib/dal";
import { accesoSeccion } from "@/lib/datos/secciones";
import { leerMisTareas } from "@/lib/datos/tareas";

export const metadata: Metadata = { title: "Mis tareas" };

// Mis tareas (mejora 15, Cristian 30 nov y 2 dic): la «Tu tarea» de cada clase abierta, exámenes y test de nivel por
// aprobar y las tareas que pone el equipo. Con el estilo de «Mis notas» v2 (tarjetas sólidas, sin maqueta: Cristian 2 dic).
async function Contenido() {
  const yo = await exigirSesion("/tareas");
  if ((await accesoSeccion(yo, "tareas")) === "candado") return <SoloCompleto {...CANDADOS.tareas} />;
  return <MisTareas tareas={await leerMisTareas(yo)} conEntregables={yo.plan === "completo"} />;
}

export default function PaginaTareas() {
  return (
    <Suspense fallback={<p className="cargando">Cargando tus tareas…</p>}>
      <Contenido />
    </Suspense>
  );
}
