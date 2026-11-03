// Logo arriba y tarjeta de cristal centrada (maquetas/acceso.html) de las páginas públicas de acceso (login, solicitar acceso, crear y recuperar contraseña).
import type { ReactNode } from "react";

export function CajaAcceso({ titulo, texto, children }: { titulo: string; texto?: ReactNode; children: ReactNode }) {
  return (
    <main className="login">
      <div className="fondo" />
      <div className="bandera" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/marca/bandera.png" alt="" />
      </div>
      <div className="login-col">
        <div className="logo-pub">
          <span className="placa">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marca/logo.png" alt="" />
          </span>
          <span>
            Código Maestr<b>IA</b>
          </span>
        </div>
        {/* Estilo D (Cristian, 3 nov): la tarjeta azul noche con aurora de la marca (premium.css) */}
        <section className="login-caja pd-lienzo aparece">
          <div className="pd-aurora" aria-hidden="true"><i /><i /><i /></div><div className="pd-rejilla" aria-hidden="true" />
          <h1>{titulo}</h1>
          {texto && <p>{texto}</p>}
          {children}
        </section>
        <p className="login-nota login-legal">
          <a href="/terminos">Términos</a> · <a href="/privacidad">Privacidad</a>
        </p>
      </div>
    </main>
  );
}
