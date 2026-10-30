import type { Metadata } from "next";
import { Suspense } from "react";
import { CajaAcceso } from "@/components/acceso/Caja";
import { FormRecuperar } from "@/components/acceso/Formularios";

export const metadata: Metadata = { title: "Recuperar contraseña" };

type Props = { searchParams: Promise<{ enlace?: string }> };

async function Aviso({ searchParams }: Props) {
  const { enlace } = await searchParams;
  return enlace === "caducado" ? <p className="login-nota">El enlace ha caducado o ya se usó. Pide uno nuevo.</p> : null;
}

export default function PaginaRecuperar({ searchParams }: Props) {
  return (
    <CajaAcceso titulo="Recupera tu contraseña" texto="Te enviamos un enlace para crear una nueva.">
      <Suspense fallback={null}>
        <Aviso searchParams={searchParams} />
      </Suspense>
      <FormRecuperar />
    </CajaAcceso>
  );
}
