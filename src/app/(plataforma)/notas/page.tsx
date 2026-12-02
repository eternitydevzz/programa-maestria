import type { Metadata } from "next";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { accesoSeccion } from "@/lib/datos/secciones";
import { Suspense } from "react";
import { MisNotas } from "@/components/notas/MisNotas";
import { exigirSesion } from "@/lib/dal";
import { leerMisNotas, leerNotasLibres } from "@/lib/datos/notas";
import { zonaValida } from "@/lib/directos/horario";

export const metadata: Metadata = { title: "Mis notas" };

// Mis notas v2 (maquetas/notas-v2a.html «Cuaderno», Cristian 2 dic): lista a la izquierda (notas libres y de cada clase)
// y la nota abierta a la derecha, que se escribe y se guarda sola.
async function Contenido() {
  const yo = await exigirSesion("/notas");
  if ((await accesoSeccion(yo, "notas")) === "candado") return <SoloCompleto {...CANDADOS.notas} />;
  const [notas, libres] = await Promise.all([leerMisNotas(yo.id), leerNotasLibres(yo.id)]);
  return <MisNotas notas={notas} libres={libres} zona={zonaValida(yo.zona_horaria) ? yo.zona_horaria : "America/New_York"} />;
}

export default function PaginaNotas() {
  return (
    <>
      <Suspense fallback={<p className="cargando">Cargando tus notas…</p>}>
        <Contenido />
      </Suspense>
    </>
  );
}
