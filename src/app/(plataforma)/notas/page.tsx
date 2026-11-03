import type { Metadata } from "next";
import { PortadaD } from "@/components/ui/PortadaD";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { accesoSeccion } from "@/lib/datos/secciones";
import { Suspense } from "react";
import { MisNotas } from "@/components/notas/MisNotas";
import { exigirSesion } from "@/lib/dal";
import { leerMisNotas } from "@/lib/datos/notas";
import { zonaValida } from "@/lib/directos/horario";

export const metadata: Metadata = { title: "Mis notas" };

// Mis notas (§7.11): por módulo, con buscador; cada nota enlaza a su clase. No hay maqueta: estilo de la Biblioteca.
async function Contenido() {
  const yo = await exigirSesion("/notas");
  if ((await accesoSeccion(yo, "notas")) === "candado") return <SoloCompleto {...CANDADOS.notas} />;
  const notas = await leerMisNotas(yo.id);
  return <MisNotas notas={notas} zona={zonaValida(yo.zona_horaria) ? yo.zona_horaria : "America/New_York"} />;
}

export default function PaginaNotas() {
  return (
    <>
      <PortadaD etiqueta="Mis notas" titulo="Lo que has apuntado en" resalta="cada clase" texto="Tus notas de todas las clases en un solo sitio: búscalas o fíltralas por módulo." />
      <Suspense fallback={<p className="cargando">Cargando tus notas…</p>}>
        <Contenido />
      </Suspense>
    </>
  );
}
