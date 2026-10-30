// Tarjeta de cristal centrada de las páginas públicas de acceso (login, solicitar acceso, crear y recuperar contraseña).
import type { ReactNode } from "react";

export function CajaAcceso({ titulo, texto, children }: { titulo: string; texto?: ReactNode; children: ReactNode }) {
  return (
    <main className="login">
      <div className="fondo" />
      <section className="login-caja glass aparece">
        <div className="login-marca">
          <i>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marca/logo.png" alt="" />
          </i>
          <span>
            Código Maestr<b>IA</b>
          </span>
        </div>
        <h1>{titulo}</h1>
        {texto && <p>{texto}</p>}
        {children}
      </section>
    </main>
  );
}
