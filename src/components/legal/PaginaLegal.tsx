// /terminos y /privacidad: cabecera y pie como /planes, y el texto en una columna legible (legal.css, .z-legal)
import Link from "next/link";
import type { TextoLegal } from "@/lib/legal/textos";

export function PaginaLegal({ texto }: { texto: TextoLegal }) {
  return (
    <main className="publica">
      <div className="fondo" />
      <div className="publica-cab">
        <Link href="/" className="logo-pub">
          <span className="placa">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marca/logo.png" alt="" />
          </span>
          <span>Código Maestr<b>IA</b></span>
        </Link>
        <Link href="/planes" className="btn-sec">Planes</Link>
      </div>
      <article className="legal">
        <span className="mono">Actualizado el {texto.actualizado}</span>
        <h1>{texto.titulo}</h1>
        <p className="legal-aviso">{texto.aviso}</p>
        <nav className="legal-indice" aria-label="Índice">
          {texto.secciones.map((s) => <a key={s.id} href={`#${s.id}`}>{s.h}</a>)}
        </nav>
        {texto.secciones.map((s) => (
          <section key={s.id} id={s.id}>
            <h2>{s.h}</h2>
            {s.p.map((p) => <p key={p}>{p}</p>)}
          </section>
        ))}
      </article>
      <footer className="publica-pie">
        <span>Código Maestria · Eternity Group</span>
        <Link href="/terminos">Términos</Link>
        <Link href="/privacidad">Privacidad</Link>
      </footer>
    </main>
  );
}
