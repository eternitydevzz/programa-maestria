import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { exigirSesion } from "@/lib/dal";
import { leerModulo } from "@/lib/datos/programa";

type Params = Promise<{ modulo: string }>;

// /classroom/m01 → primera clase abierta del módulo (o la primera, que enseñará su candado)
async function IrAPrimeraClase({ params }: { params: Params }): Promise<null> {
  const { modulo } = await params;
  const yo = await exigirSesion(`/classroom/${modulo}`);
  const datos = await leerModulo(yo, modulo);
  const primera = datos && (datos.clases.find((c) => !c.candado) ?? datos.clases[0]);
  if (!datos || !primera) notFound();
  redirect(`/classroom/${datos.modulo.slug}/${primera.num}`);
}

export default function PaginaModulo({ params }: { params: Params }) {
  return (
    <Suspense fallback={<p className="cargando">Abriendo módulo…</p>}>
      <IrAPrimeraClase params={params} />
    </Suspense>
  );
}
