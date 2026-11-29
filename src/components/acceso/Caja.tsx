// Logo arriba y tarjeta centrada de las páginas públicas de acceso (login, solicitar acceso, crear y recuperar
// contraseña, entrar con enlace, 404 y pago recibido). Login v2 (maquetas/acceso-v2b.html, Jose 28 nov): tarjeta de
// cristal CLARO (antes azul noche con aurora) y, en entrar y solicitar, las pestañas «Entrar | Solicitar acceso».
// Solo cambia lo visual: los textos y el funcionamiento son los de siempre.
import Link from "next/link";
import type { ReactNode } from "react";

type Pestana = "entrar" | "solicitar";

function Pestanas({ actual }: { actual: Pestana }) {
  return (
    <nav className="login-pestanas" aria-label="Entrar o solicitar acceso">
      <Link href="/login" aria-current={actual === "entrar" ? "page" : undefined}>Entrar</Link>
      <Link href="/solicitar-acceso" aria-current={actual === "solicitar" ? "page" : undefined}>Solicitar acceso</Link>
    </nav>
  );
}

export function CajaAcceso({ titulo, texto, pestanas, children }: { titulo: string; texto?: ReactNode; pestanas?: Pestana; children: ReactNode }) {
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
        <section className="login-caja aparece">
          {pestanas && <Pestanas actual={pestanas} />}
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
