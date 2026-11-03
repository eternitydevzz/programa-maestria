import type { Metadata } from "next";
import { Suspense } from "react";
import { PortadaD } from "@/components/ui/PortadaD";
import { Calendario } from "@/components/calendario/Calendario";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { accesoSeccion } from "@/lib/datos/secciones";
import { exigirSesion } from "@/lib/dal";
import { leerDirectosAlumno } from "@/lib/datos/directos";

export const metadata: Metadata = { title: "Calendario" };

// Directos L · X · V y sus grabaciones: solo programa completo (§2.1). El Club ve el candado también por la URL.
async function Contenido() {
  const yo = await exigirSesion("/calendario");
  if ((await accesoSeccion(yo, "calendario")) === "candado") return <SoloCompleto {...CANDADOS.calendario} />;
  return <Calendario {...await leerDirectosAlumno(yo.id)} />;
}

export default function PaginaCalendario() {
  return (
    <>
      <PortadaD etiqueta="Calendario" titulo="Directos" resalta="en vivo" texto="Lunes, miércoles y viernes a las 7 PM de Nueva York. Las horas salen en la tuya." />
      <Suspense fallback={<p className="cargando">Cargando…</p>}>
        <Contenido />
      </Suspense>
    </>
  );
}
