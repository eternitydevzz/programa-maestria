// Enlace de acceso del panel (Cristian, 11 nov): el token solo se gasta al pulsar «Entrar», no al abrir la página, para
// que la vista previa de WhatsApp (que abre el enlace sola) no lo deje caducado. /auth/ ya es pública (rutas.ts).
import type { Metadata } from "next";
import { Suspense } from "react";
import { CajaAcceso } from "@/components/acceso/Caja";

export const metadata: Metadata = { title: "Entrar", robots: { index: false } };

type Props = { searchParams: Promise<{ t?: string }> };

// Leer la URL es dato de petición: va dentro de <Suspense> (cacheComponents), como en /recuperar
async function Boton({ searchParams }: Props) {
  const { t } = await searchParams;
  if (!t) return <p className="login-nota">Este enlace no es válido. Pide uno nuevo o <a href="/login">entra con tu contraseña</a>.</p>;
  return (
    <form action="/auth/confirmar" method="get">
      <input type="hidden" name="token_hash" value={t} />
      <input type="hidden" name="type" value="magiclink" />
      <button type="submit" className="btn">Entrar</button>
    </form>
  );
}

export default function PaginaEntrar({ searchParams }: Props) {
  return (
    <CajaAcceso titulo="Entra a la academia" texto="Pulsa el botón y entras sin contraseña. Si quieres, después creas una.">
      <Suspense fallback={null}>
        <Boton searchParams={searchParams} />
      </Suspense>
    </CajaAcceso>
  );
}
