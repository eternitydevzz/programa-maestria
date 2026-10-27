import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/components/Icon";
import { Leccion } from "@/components/classroom/Leccion";
import { buscarModulo } from "@/lib/datos";
import { clasesDe } from "@/lib/tipos";

type Params = Promise<{ modulo: string; clase: string }>;

export const metadata: Metadata = { title: "Clase" };

async function Contenido({ params }: { params: Params }) {
  const { modulo, clase } = await params;
  const m = await buscarModulo(modulo);
  if (!m) notFound();
  const clases = clasesDe(m);
  const i = clases.findIndex((c) => c.num === clase);
  if (i < 0) notFound();
  const fase = m.fase === null ? "Bonus" : `Fase ${m.fase}`;

  return (
    <>
      <section className="clase-cab aparece">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={m.portada} alt="" />
        <Link href="/classroom" className="volver">
          <Icon nombre="izquierda" /> Volver al Classroom
        </Link>
        <span className="mono">
          {m.codigo} · {fase} · {m.semanas}
        </span>
        <h2>{m.titulo}</h2>
      </section>
      <Leccion modulo={m} indice={i} />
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
