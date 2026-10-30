"use client";
// Enseña los primeros «n» y un botón «Ver todos (N) ↓» para el resto (recoger() de la Biblioteca, web/comun.js).
// Mientras se busca («buscando»), se ven todos los que coinciden aunque esté recogida.
import { Children, useState, type ReactNode } from "react";

type Props = { n: number; etiqueta?: string; buscando?: boolean; className?: string; children: ReactNode };

export function ListaRecogida({ n, etiqueta = "todos", buscando = false, className, children }: Props) {
  const [abierta, setAbierta] = useState(false);
  const items = Children.toArray(children);
  const recoge = !buscando && !abierta && items.length > n;
  return (
    <>
      <div className={className}>{recoge ? items.slice(0, n) : items}</div>
      {!buscando && items.length > n && (
        <button type="button" className="ver-todos chip" aria-expanded={abierta} onClick={() => setAbierta(!abierta)}>
          {abierta ? "Ver menos ↑" : `Ver ${etiqueta} (${items.length}) ↓`}
        </button>
      )}
    </>
  );
}
