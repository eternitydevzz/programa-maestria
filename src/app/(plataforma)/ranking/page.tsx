import type { Metadata } from "next";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { accesoSeccion } from "@/lib/datos/secciones";
import { Suspense } from "react";
import { Ranking } from "@/components/ranking/Ranking";
import { exigirSesion } from "@/lib/dal";
import { leerRanking } from "@/lib/datos/ranking";
import { esquemaPeriodo } from "@/lib/ranking";

export const metadata: Metadata = { title: "Ranking" };

type Props = { searchParams: Promise<{ periodo?: string }> };

// Lo de cada alumno no se cachea: se lee con su sesión en cada petición (técnico §6)
async function Contenido({ searchParams }: Props) {
  const yo = await exigirSesion("/ranking");
  if ((await accesoSeccion(yo, "ranking")) === "candado") return <SoloCompleto {...CANDADOS.ranking} />;
  const periodo = esquemaPeriodo.parse((await searchParams).periodo);
  const datos = await leerRanking(periodo);
  return <Ranking periodo={periodo} {...datos} completo={yo.plan === "completo"} femenino={yo.tratamiento === "femenino"} />;
}

export default function PaginaRanking({ searchParams }: Props) {
  return (
    <Suspense fallback={<p className="cargando">Cargando el ranking…</p>}>
      <Contenido searchParams={searchParams} />
    </Suspense>
  );
}
