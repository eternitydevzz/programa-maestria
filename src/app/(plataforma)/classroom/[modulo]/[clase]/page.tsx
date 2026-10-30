import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CabeceraClase, ClaseCerrada } from "@/components/clase/PartesClase";
import { VistaClase } from "@/components/clase/VistaClase";
import { Entregable } from "@/components/entregables/Entregable";
import { exigirSesion } from "@/lib/dal";
import { leerClaseCompleta, leerModulo, vistaDe } from "@/lib/datos/programa";

type Params = Promise<{ modulo: string; clase: string }>;

export const metadata: Metadata = { title: "Clase" };

async function Contenido({ params }: { params: Params }) {
  const { modulo, clase } = await params;
  const yo = await exigirSesion(`/classroom/${modulo}/${clase}`);
  const datos = await leerModulo(yo, modulo);
  if (!datos) notFound();
  const actual = datos.clases.find((c) => c.num === clase);
  if (!actual) notFound();
  const m = datos.modulo;

  const cabecera = <CabeceraClase m={m} num={actual.num} total={datos.clases.length} />;

  // El contenido protegido no se pide si la clase está cerrada (y RLS tampoco lo daría)
  if (actual.candado) {
    return (
      <>
        {cabecera}
        <ClaseCerrada motivo={actual.candado.motivo} abre={actual.candado.motivo === "tiempo" ? actual.candado.abre : undefined} />
      </>
    );
  }
  const [todo, v] = await Promise.all([leerClaseCompleta(yo, actual.id), vistaDe(yo)]);
  return (
    <>
      {cabecera}
      <VistaClase modulo={m} clases={datos.clases} actual={actual} club={v.plan === "membresia"} {...todo}
        entregable={<Suspense fallback={null}><Entregable claseId={actual.id} /></Suspense>} />
    </>
  );
}

export default function PaginaClase({ params }: { params: Params }) {
  return (
    <Suspense fallback={<p className="cargando">Cargando clase…</p>}>
      <Contenido params={params} />
    </Suspense>
  );
}
