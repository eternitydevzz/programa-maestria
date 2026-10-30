import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/components/Icon";
import { Leccion } from "@/components/classroom/Leccion";
import { exigirSesion } from "@/lib/dal";
import { leerContenido, leerModulo } from "@/lib/datos/programa";
import { clienteServidor } from "@/lib/supabase/servidor";

type Params = Promise<{ modulo: string; clase: string }>;

export const metadata: Metadata = { title: "Clase" };

function Cerrada({ motivo, abre }: { motivo: "plan" | "tiempo"; abre?: string }) {
  const fecha = abre ? new Date(`${abre}T00:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "long" }) : "";
  return (
    <section className="clase-cerrada glass aparece">
      <span className="cand-gr">
        <Icon nombre="candado" />
      </span>
      <h2>{motivo === "plan" ? "Esta clase está en el programa completo" : `Esta clase se abre el ${fecha}`}</h2>
      <p>{motivo === "plan" ? "Tu progreso se mantiene si pasas al programa completo." : "Cada semana se abre un módulo nuevo. Mientras tanto, sigue con lo que ya tienes abierto."}</p>
      <Link href="/classroom" className="btn">
        Volver al Classroom
      </Link>
    </section>
  );
}

async function Contenido({ params }: { params: Params }) {
  const { modulo, clase } = await params;
  const yo = await exigirSesion(`/classroom/${modulo}/${clase}`);
  const datos = await leerModulo(yo, modulo);
  if (!datos) notFound();
  const actual = datos.clases.find((c) => c.num === clase);
  if (!actual) notFound();
  const m = datos.modulo;
  const fase = m.fase === null ? null : `Fase ${m.fase}`;

  const cabecera = (
    <section className="clase-cab aparece">
      {m.portada && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={m.portada} alt="" />
      )}
      <Link href="/classroom" className="volver">
        <Icon nombre="izquierda" /> Volver al Classroom
      </Link>
      <span className="mono">{[m.codigo, fase].filter(Boolean).join(" · ")}</span>
      <h2>{m.titulo}</h2>
    </section>
  );

  // El contenido protegido no se pide si la clase está cerrada (y RLS tampoco lo daría)
  if (actual.candado) {
    return (
      <>
        {cabecera}
        <Cerrada motivo={actual.candado.motivo} abre={actual.candado.motivo === "tiempo" ? actual.candado.abre : undefined} />
      </>
    );
  }
  const supabase = await clienteServidor();
  const [contenido, { data: fila }] = await Promise.all([
    leerContenido(actual.id),
    supabase.from("clases").select("activo").eq("id", actual.id).single(),
  ]);
  return (
    <>
      {cabecera}
      <Leccion modulo={m} clases={datos.clases} actual={actual} activo={fila?.activo ?? null} resumen={contenido?.resumen ?? null} club={yo.plan === "membresia"} />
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
