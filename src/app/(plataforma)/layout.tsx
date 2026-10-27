// Marco con menú lateral y cabecera para todas las páginas de la plataforma (el login va fuera).
import { Suspense } from "react";
import { AvanceTarjeta } from "@/components/Progreso";
import { Shell } from "@/components/Shell";
import { leerPrograma, totalClases } from "@/lib/datos";
import { SEMANA_ACTUAL, TOTAL_SEMANAS } from "@/lib/tipos";

async function Avance() {
  const { modulos } = await leerPrograma();
  return <AvanceTarjeta total={totalClases(modulos)} semana={SEMANA_ACTUAL} semanas={TOTAL_SEMANAS} />;
}

export default function LayoutPlataforma({ children }: LayoutProps<"/">) {
  const avance = (
    <Suspense fallback={<AvanceTarjeta total={0} semana={SEMANA_ACTUAL} semanas={TOTAL_SEMANAS} />}>
      <Avance />
    </Suspense>
  );
  return <Shell avance={avance}>{children}</Shell>;
}
