import type { Metadata } from "next";
import { Suspense } from "react";
import { Resumen } from "@/components/panel/Resumen";
import { exigirRol } from "@/lib/dal";
import { leerResumen } from "@/lib/datos/panel";

export const metadata: Metadata = { title: "Resumen" };

// Solo el admin (Cristian, 31 oct). Lo de cada petición, sin caché (técnico §6). La portada («Hola», MRR y acceso)
// va dentro de Resumen porque necesita las cifras (rebranding, 5 dic)
async function Contenido() {
  const yo = await exigirRol("admin");
  const { r, modulos, canjesPendientes } = await leerResumen();
  return <Resumen nombre={yo.nombre} r={r} modulos={modulos} canjesPendientes={canjesPendientes} />;
}

export default function PaginaResumen() {
  return (
    <Suspense fallback={<p className="cargando">Cargando el resumen…</p>}>
      <Contenido />
    </Suspense>
  );
}
