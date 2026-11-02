import Link from "next/link";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { accesoSeccion } from "@/lib/datos/secciones";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/components/Icon";
import { exigirSesion } from "@/lib/dal";
import { leerModulo } from "@/lib/datos/programa";

type Params = Promise<{ modulo: string }>;

// /classroom/m01 → primera clase abierta del módulo (o la primera, que enseñará su candado).
// Un módulo abierto sin clases todavía (Director AI, ¿Cómo vender en USA?…): «Las clases están en camino» (§7.4).
async function IrAPrimeraClase({ params }: { params: Params }) {
  const { modulo } = await params;
  const yo = await exigirSesion(`/classroom/${modulo}`);
  if ((await accesoSeccion(yo, "classroom")) === "candado") return <SoloCompleto {...CANDADOS.classroom} />;
  const datos = await leerModulo(yo, modulo);
  if (!datos) notFound();
  const primera = datos.clases.find((c) => !c.candado) ?? datos.clases[0];
  if (primera) redirect(`/classroom/${datos.modulo.slug}/${primera.num}`);
  const m = datos.modulo;
  return (
    <>
      <section className="cabeza aparece">
        {m.portada && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={m.portada} alt="" />
        )}
        <Link href="/classroom">
          <Icon nombre="izquierda" /> Volver al Classroom
        </Link>
        <span className="mono">{[m.codigo, m.fase === null ? null : `Fase ${m.fase}`].filter(Boolean).join(" · ")}</span>
        <h1>{m.titulo}</h1>
      </section>
      <section className="clase-cerrada glass aparece">
        <span className="cand-gr">
          <Icon nombre="video" />
        </span>
        <h2>Las clases de este módulo están en camino</h2>
        <p>Te avisamos cuando se publiquen. Mientras tanto, sigue con lo que ya tienes abierto.</p>
        <Link href="/classroom" className="btn">
          Volver al Classroom
        </Link>
      </section>
    </>
  );
}

export default function PaginaModulo({ params }: { params: Params }) {
  return (
    <Suspense fallback={<p className="cargando">Abriendo módulo…</p>}>
      <IrAPrimeraClase params={params} />
    </Suspense>
  );
}
