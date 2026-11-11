// Enlace de acceso del panel (Cristian, 11 nov): el token solo se gasta al pulsar «Entrar», no al abrir la página, para
// que la vista previa de WhatsApp (que abre el enlace sola) no lo deje caducado. /auth/ ya es pública (rutas.ts).
import type { Metadata } from "next";
import { CajaAcceso } from "@/components/acceso/Caja";

export const metadata: Metadata = { title: "Entrar", robots: { index: false } };

export default async function PaginaEntrar({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  if (!t) return <CajaAcceso titulo="Enlace no válido" texto={<>Pide uno nuevo o <a href="/login">entra con tu contraseña</a>.</>}>{null}</CajaAcceso>;
  return (
    <CajaAcceso titulo="Entra a la academia" texto="Pulsa el botón y entras directo, sin contraseña.">
      <form action="/auth/confirmar" method="get">
        <input type="hidden" name="token_hash" value={t} />
        <input type="hidden" name="type" value="magiclink" />
        <button type="submit" className="btn">Entrar</button>
      </form>
    </CajaAcceso>
  );
}
