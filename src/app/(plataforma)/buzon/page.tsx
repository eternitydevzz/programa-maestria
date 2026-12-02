import type { Metadata } from "next";
import { Suspense } from "react";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { Buzon } from "@/components/oleada4/Buzon";
import { esEquipo, accesoSeccion } from "@/lib/datos/secciones";
import { exigirSesion } from "@/lib/dal";
import { leerBuzon } from "@/lib/datos/oleada4";

export const metadata: Metadata = { title: "Buzón de mejoras" };

// Buzón de mejoras (mejora 13): todos los alumnos con sesión; el equipo marca el estado
async function Contenido() {
  const yo = await exigirSesion("/buzon");
  if ((await accesoSeccion(yo, "buzon")) === "candado") return <SoloCompleto {...CANDADOS.buzon} />;
  return <Buzon propuestas={await leerBuzon()} equipo={esEquipo(yo)} />;
}

export default function PaginaBuzon() {
  return <Suspense fallback={<p className="cargando">Cargando el buzón…</p>}><Contenido /></Suspense>;
}
