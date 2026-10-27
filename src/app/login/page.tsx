import type { Metadata } from "next";
import { FormLogin } from "@/components/login/FormLogin";

export const metadata: Metadata = { title: "Entrar" };

export default function PaginaLogin() {
  return (
    <main className="login">
      <div className="fondo" />
      <section className="login-caja glass aparece">
        <div className="login-marca">
          <i>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marca/maestria-marca.png" alt="" />
          </i>
          <span>
            Código Maestr<b>IA</b>
            <small>ACADEMIA · 2X</small>
          </span>
        </div>
        <h1>Entra a tu programa</h1>
        <p>Accede con el email y la contraseña de tu cuenta del Sistema MaestrIA 2X.</p>
        <FormLogin />
      </section>
    </main>
  );
}
