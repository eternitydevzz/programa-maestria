import type { Metadata } from "next";
import { Suspense } from "react";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { Bolsa } from "@/components/oleada4/Bolsa";
import { exigirSesion } from "@/lib/dal";
import { leerBolsa, leerTerminados } from "@/lib/datos/oleada4";
import { accesoSeccion } from "@/lib/datos/secciones";

export const metadata: Metadata = { title: "Bolsa de trabajo" };

// Bolsa de trabajo (mejora 10, Cristian 30 nov): solo programa completo; el Club ve el candado
async function Contenido() {
  const yo = await exigirSesion("/bolsa");
  if ((await accesoSeccion(yo, "bolsa")) === "candado") return <SoloCompleto {...CANDADOS.bolsa} />;
  const [ofertas, terminados] = await Promise.all([leerBolsa(yo.id), leerTerminados()]);
  return <Bolsa ofertas={ofertas} terminados={terminados} />;
}

export default function PaginaBolsa() {
  return <Suspense fallback={<p className="cargando">Cargando la bolsa…</p>}><Contenido /></Suspense>;
}
