import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CajaAcceso } from "@/components/acceso/Caja";
import { FormCrearClave } from "@/components/acceso/Formularios";
import { usuarioActual } from "@/lib/dal";

export const metadata: Metadata = { title: "Crear contraseña" };

// Se llega desde /auth/confirmar con la sesión ya creada; sin sesión, el enlace caducó
async function Contenido() {
  const yo = await usuarioActual();
  if (!yo) redirect("/recuperar?enlace=caducado");
  const nombre = yo.nombre.split(" ")[0];
  return (
    <CajaAcceso titulo={`Hola, ${nombre}. Crea tu contraseña`} texto="La usarás para entrar desde cualquier dispositivo.">
      <FormCrearClave />
    </CajaAcceso>
  );
}

export default function PaginaCrearClave() {
  return (
    <Suspense fallback={<CajaAcceso titulo="Crea tu contraseña"><p className="cargando">Cargando…</p></CajaAcceso>}>
      <Contenido />
    </Suspense>
  );
}
