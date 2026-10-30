"use client";
// Renombrar haciendo clic donde está el texto (§8): clic → campo; Intro o salir del campo guarda; Esc cancela.
import { useState } from "react";

type Props = { valor: string; alGuardar: (nuevo: string) => void; etiqueta: string; className?: string; como?: "span" | "h2" };

export function TextoEditable({ valor, alGuardar, etiqueta, className, como = "span" }: Props) {
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState(valor);
  const Tag = como;

  if (!editando)
    return (
      <Tag className={className}>
        <button type="button" className="editable" title="Clic para cambiarlo" aria-label={`${etiqueta}: ${valor}. Pulsa para cambiarlo`} onClick={(e) => { e.stopPropagation(); setTexto(valor); setEditando(true); }}>
          {valor}
        </button>
      </Tag>
    );

  const terminar = (guardar: boolean) => {
    setEditando(false);
    const limpio = texto.trim();
    if (guardar && limpio.length >= 2 && limpio !== valor) alGuardar(limpio);
  };
  return (
    <input
      className={`editable-campo ${className ?? ""}`}
      aria-label={etiqueta}
      value={texto}
      maxLength={120}
      autoFocus
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => setTexto(e.target.value)}
      onBlur={() => terminar(true)}
      onKeyDown={(e) => {
        if (e.key === "Enter") { e.preventDefault(); terminar(true); }
        if (e.key === "Escape") { e.preventDefault(); terminar(false); }
      }}
    />
  );
}
