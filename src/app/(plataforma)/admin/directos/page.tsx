import type { Metadata } from "next";
import { PortadaD } from "@/components/ui/PortadaD";
import { Suspense } from "react";
import { Directos } from "@/components/panel/Directos";
import { exigirRol } from "@/lib/dal";
import { leerDirectosEquipo, leerRespuestas } from "@/lib/datos/directos";

export const metadata: Metadata = { title: "Directos" };

type Props = { searchParams: Promise<{ id?: string }> };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// El equipo ve los directos y las respuestas; escribe el admin
async function Contenido({ searchParams }: Props) {
  const yo = await exigirRol("admin", "editor", "revisor");
  const { id } = await searchParams;
  const abierto = id && UUID.test(id) ? id : null;
  const [datos, respuestas] = await Promise.all([leerDirectosEquipo(), abierto ? leerRespuestas(abierto) : Promise.resolve([])]);
  return <Directos {...datos} abierto={abierto} respuestas={respuestas} esAdmin={yo.rol === "admin"} />;
}

export default function PaginaDirectos({ searchParams }: Props) {
  return (
    <>
      <PortadaD etiqueta="Panel" titulo="Directos" texto="Los directos de lunes, miércoles y viernes, sus enlaces y sus grabaciones." />
      <Suspense fallback={<p className="cargando">Cargando los directos…</p>}>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </>
  );
}
