import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CajaAcceso } from "@/components/acceso/Caja";
import { FormCrearClave } from "@/components/acceso/Formularios";
import { usuarioActual } from "@/lib/dal";

export const metadata: Metadata = { title: "Crear contraseña" };

type Props = { searchParams: Promise<{ enlace?: string }> };

// Se llega desde /auth/confirmar con la sesión ya creada; sin sesión, el enlace caducó.
// Con ?enlace=1 (enlace de acceso de la ficha, Cristian 11 nov) la contraseña es opcional: «Ahora no» entra sin crearla
async function Contenido({ searchParams }: Props) {
  const yo = await usuarioActual();
  if (!yo) redirect("/recuperar?enlace=caducado");
  const { enlace } = await searchParams;
  const nombre = yo.nombre.split(" ")[0];
  return (
    <CajaAcceso titulo={`Hola, ${nombre}. Crea tu contraseña`} texto="La usarás para entrar desde cualquier dispositivo.">
      <FormCrearClave />
      {enlace === "1" && (
        <div className="login-enlaces">
          <Link href="/inicio">Ahora no, entrar a la academia →</Link>
        </div>
      )}
    </CajaAcceso>
  );
}

export default function PaginaCrearClave({ searchParams }: Props) {
  return (
    <Suspense fallback={<CajaAcceso titulo="Crea tu contraseña"><p className="cargando">Cargando…</p></CajaAcceso>}>
      <Contenido searchParams={searchParams} />
    </Suspense>
  );
}
