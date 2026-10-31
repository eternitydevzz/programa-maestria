import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Planes } from "@/components/planes/Planes";
import { usuarioActual } from "@/lib/dal";

export const metadata: Metadata = { title: "Planes" };

async function ConSesion() {
  const yo = await usuarioActual();
  return <Planes conSesion={Boolean(yo)} />;
}

export default function PaginaPlanes() {
  return (
    <main className="publica">
      <div className="fondo" />
      <div className="bandera" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/marca/bandera.png" alt="" />
      </div>
      <div className="publica-cab">
        <Link href="/" className="logo-pub">
          <span className="placa">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marca/logo.png" alt="" />
          </span>
          <span>Código Maestr<b>IA</b></span>
        </Link>
        <Link href="/login" className="btn-sec">Entrar</Link>
      </div>
      <section className="publica-portada">
        <span className="mono">Planes</span>
        <h1>Elige cómo quieres aprender a <em>Vender Sistemas IA en USA</em></h1>
        <p>No veas 1.000 horas de vídeo: dale 1.000 horas de trabajo a la IA. Sin promesas de ingresos: tu resultado depende de lo que hagas.</p>
      </section>
      <Suspense fallback={<Planes conSesion={false} />}>
        <ConSesion />
      </Suspense>
      <footer className="publica-pie">
        <span>Código Maestria</span>
        <Link href="/terminos">Términos</Link>
        <Link href="/privacidad">Privacidad</Link>
      </footer>
    </main>
  );
}
