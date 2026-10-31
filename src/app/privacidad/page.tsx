import type { Metadata } from "next";
import Link from "next/link";
import { CajaAcceso } from "@/components/acceso/Caja";

export const metadata: Metadata = { title: "Privacidad" };

// Provisional hasta el lanzamiento (textos legales en la Fase C): la casilla de /planes enlaza aquí y no puede dar 404
export default function Privacidad() {
  return (
    <CajaAcceso titulo="Privacidad" texto="Estamos terminando el texto de privacidad. Lo publicaremos aquí antes de abrir las ventas.">
      <p className="login-nota">Si tienes una duda sobre tus datos, escríbenos a <a href="mailto:info@codigomaestria.com">info@codigomaestria.com</a>.</p>
      <p className="login-nota"><Link href="/planes">Volver a los planes</Link></p>
    </CajaAcceso>
  );
}
