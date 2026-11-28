import type { Metadata } from "next";
import { Suspense } from "react";
import { CajaAcceso } from "@/components/acceso/Caja";
import { FormEntrar } from "@/components/acceso/Formularios";

export const metadata: Metadata = { title: "Entrar" };

type Props = { searchParams: Promise<{ desde?: string }> };

// Lee ?desde= (a dónde volver tras entrar) dentro de Suspense: con Cache Components es un dato de la petición
async function Formulario({ searchParams }: Props) {
  const { desde } = await searchParams;
  return <FormEntrar desde={desde} />;
}

export default function PaginaLogin({ searchParams }: Props) {
  return (
    <CajaAcceso titulo="Entra en Código Maestria" texto="Tus clases, tu nivel y tus Sistemas, donde los dejaste." pestanas="entrar">
      <Suspense fallback={<FormEntrar />}>
        <Formulario searchParams={searchParams} />
      </Suspense>
    </CajaAcceso>
  );
}
