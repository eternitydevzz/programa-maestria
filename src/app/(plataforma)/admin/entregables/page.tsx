import type { Metadata } from "next";
import { PortadaD } from "@/components/ui/PortadaD";
import { Suspense } from "react";
import { Bandeja } from "@/components/entregables/Bandeja";
import { exigirRol } from "@/lib/dal";
import { leerBandeja, leerEntregableRevisor } from "@/lib/datos/entregables";
import type { EstadoEntregable } from "@/lib/entregables/reglas";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Entregables" };

type Props = { searchParams: Promise<{ estado?: string; id?: string }> };
const ESTADOS: EstadoEntregable[] = ["enviado", "a_corregir", "aprobado"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Revisor y admin (exigirRol en la primera línea). Todo con su sesión: RLS deja ver los entregables y la pre-revisión
async function Contenido({ searchParams }: Props) {
  await exigirRol("revisor", "admin");
  const q = await searchParams;
  const estado = ESTADOS.find((e) => e === q.estado) ?? "enviado";
  const supabase = await clienteServidor();
  const [bandeja, abierto, reglas] = await Promise.all([
    leerBandeja(estado),
    q.id && UUID.test(q.id) ? leerEntregableRevisor(q.id) : Promise.resolve(null),
    supabase.rpc("reglas_puntos"),
  ]);
  const puntosAprobar = ((reglas.data ?? {}) as { entregable_aprobado?: number }).entregable_aprobado ?? 0;
  return <Bandeja estado={estado} filas={bandeja.filas} cuenta={bandeja.cuenta} abierto={abierto} puntosAprobar={puntosAprobar} />;
}

export default function PaginaEntregables({ searchParams }: Props) {
  return (
    <>
      <PortadaD etiqueta="Panel" titulo="Entregables" texto="El que más lleva esperando, arriba. Los puntos son la pre-revisión de la IA: verde cumple, ámbar a medias, rojo no cumple." />
      <Suspense fallback={<p className="cargando">Cargando entregables…</p>}>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </>
  );
}
