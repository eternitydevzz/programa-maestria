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
    return <SoloCompleto que="Calendario" titulo="Los directos están en el programa completo" texto="Directos los lunes, miércoles y viernes a las 7 PM (hora de Nueva York) y todas sus grabaciones. Tu progreso se mantiene si pasas al programa completo." />;
  }
  return <Calendario {...await leerDirectosAlumno(yo.id)} />;
}

export default function PaginaCalendario() {
  return (
    <Suspense fallback={<p className="cargando">Cargando…</p>}>
      <Contenido />
    </Suspense>
  );
}
