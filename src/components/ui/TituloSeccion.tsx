// Título de sección (§4.4): etiqueta mono numerada + h2, y a la derecha «Ver todos →» o lo que se pase en «extra».
import Link from "next/link";
import type { ReactNode } from "react";

type Props = { mono: string; titulo: ReactNode; primero?: boolean; verTodos?: { href: string; texto?: string }; extra?: ReactNode };

export function TituloSeccion({ mono, titulo, primero, verTodos, extra }: Props) {
  return (
    <div className={`titulo-sec${primero ? " primero" : ""}`}>
      <div>
        <span className="mono">{mono}</span>
        <h2>{titulo}</h2>
      </div>
      {verTodos && (
        <Link className="ver" href={verTodos.href}>
          {verTodos.texto ?? "Ver todos"} →
        </Link>
      )}
      {extra}
    </div>
  );
}
