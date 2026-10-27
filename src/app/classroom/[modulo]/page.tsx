import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { buscarModulo } from "@/lib/datos";
import { clasesDe } from "@/lib/tipos";

type Params = Promise<{ modulo: string }>;

// /classroom/m01 -> primera clase del módulo
async function IrAPrimeraClase({ params }: { params: Params }): Promise<null> {
  const { modulo } = await params;
  const m = await buscarModulo(modulo);
  const primera = m && clasesDe(m)[0];
  if (!m || !primera) notFound();
  redirect(`/classroom/${m.slug}/${primera.num}`);
}

export default function PaginaModulo({ params }: { params: Params }) {
  return (
    <Suspense fallback={<p className="cargando">Abriendo módulo…</p>}>
      <IrAPrimeraClase params={params} />
    </Suspense>
  );
}
