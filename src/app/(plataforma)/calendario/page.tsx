import type { Metadata } from "next";
import { Suspense } from "react";
import { Calendario } from "@/components/calendario/Calendario";
import { SoloCompleto } from "@/components/planes/SoloCompleto";
import { esClub, exigirSesion } from "@/lib/dal";
import { leerDirectosAlumno } from "@/lib/datos/directos";

export const metadata: Metadata = { title: "Calendario" };

// Directos L · X · V y sus grabaciones: solo programa completo (§2.1). El Club ve el candado también por la URL.
async function Contenido() {
  const yo = await exigirSesion("/calendario");
  if (esClub(yo)) {
    return <SoloCompleto que="Calendario" titulo="Los directos están en el programa completo" texto="Tres directos a la semana con el equipo, sesiones especiales y todas las grabaciones." />;
  }
  return <Calendario {...await leerDirectosAlumno(yo.id)} />;
}

export default function PaginaCalendario() {
  return (
    <>
      <div className="titulo-sec primero">
        <div>
          <span className="mono">Calendario</span>
          <h2>Directos en vivo</h2>
          <p className="sub-cal">Lunes, miércoles y viernes a las 7 PM de Nueva York. Las horas salen en la tuya.</p>
        </div>
      </div>
      <Suspense fallback={<p className="cargando">Cargando…</p>}>
        <Contenido />
      </Suspense>
    </>
  );
}
