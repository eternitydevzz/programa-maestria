import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CabeceraClase, ClaseCerrada } from "@/components/clase/PartesClase";
import { VistaClase } from "@/components/clase/VistaClase";
import { Entregable } from "@/components/entregables/Entregable";
import { exigirSesion } from "@/lib/dal";
import { idDeClase, leerClaseCompleta, leerModulo, vistaDe } from "@/lib/datos/programa";

type Params = Promise<{ modulo: string; clase: string }>;

export const metadata: Metadata = { title: "Clase" };

async function Contenido({ params }: { params: Params }) {
  const { modulo, clase } = await params;
  const yo = await exigirSesion(`/classroom/${modulo}/${clase}`);
  // El contenido se pide a la vez que el módulo (no después): si la clase está cerrada, RLS no lo da y aquí se descarta
  const contenido = idDeClase(yo, modulo, clase).then((id) => (id ? leerClaseCompleta(yo, id) : null));
  contenido.catch(() => undefined); // si la clase está cerrada o no existe no se espera: que su fallo no quede sin atender
  const [datos, v] = await Promise.all([leerModulo(yo, modulo), vistaDe(yo)]);
  if (!datos) notFound();
  const actual = datos.clases.find((c) => c.num === clase);
  if (!actual) notFound();
  const m = datos.modulo;

  const cabecera = (extra?: { duracion: number | null; activo: string | null }) => (
    <CabeceraClase m={m} num={actual.num} total={datos.clases.length} titulo={actual.titulo} grupo={actual.grupo} {...extra} />
  );

  // Clase cerrada: su contenido no se enseña (y RLS tampoco lo da)
  if (actual.candado) {
    return (
      <>
        {cabecera()}
        <ClaseCerrada motivo={actual.candado.motivo} abre={actual.candado.motivo === "tiempo" ? actual.candado.abre : undefined} />
      </>
    );
  }
  const todo = await contenido;
  if (!todo) notFound();
  return (
    <>
      {cabecera({ duracion: todo.duracion, activo: todo.activo })}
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
