import type { Metadata } from "next";
import { Suspense } from "react";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { Canjear } from "@/components/oleada4/Canjear";
import { exigirSesion } from "@/lib/dal";
import { leerMisCanjes } from "@/lib/datos/oleada4";
import { accesoSeccion } from "@/lib/datos/secciones";

export const metadata: Metadata = { title: "Canjear puntos" };

// Canjear puntos (mejora 16, Cristian 30 nov): también el Club
async function Contenido() {
  const yo = await exigirSesion("/canjear");
  if ((await accesoSeccion(yo, "canjear")) === "candado") return <SoloCompleto {...CANDADOS.canjear} />;
  return <Canjear {...await leerMisCanjes(yo.id)} />;
}

export default function PaginaCanjear() {
  return <Suspense fallback={<p className="cargando">Cargando tus puntos…</p>}><Contenido /></Suspense>;
}
