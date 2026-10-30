"use client";
// Prompt con cabecera, «Copiar prompt» y los huecos [ASÍ] en amarillo (§7.5)
import { useState, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { partirHuecos } from "@/lib/clase/contenido";

export async function copiarTexto(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}

export function BotonCopiar({ texto, etiqueta = "Copiar" }: { texto: string; etiqueta?: string }) {
  const [hecho, setHecho] = useState(false);
  return (
    <button type="button" className="btn-sec peque" onClick={async () => { if (await copiarTexto(texto)) { setHecho(true); setTimeout(() => setHecho(false), 1800); } }}>
      <Icon nombre={hecho ? "check" : "copiar"} /> {hecho ? "Copiado" : etiqueta}
    </button>
  );
}

// «acciones» sustituye al botón de copiar (por ejemplo, en las skills: copiar texto y descargar SKILL.md)
export function BloquePrompt({ titulo, texto, acciones, children }: { titulo: string; texto?: string; acciones?: ReactNode; children?: ReactNode }) {
  return (
    <div className="prompt-card">
      <header>
        <b>{titulo}</b>
        {acciones ?? (texto !== undefined && <BotonCopiar texto={texto} etiqueta="Copiar prompt" />)}
      </header>
      {texto !== undefined && <pre>{partirHuecos(texto).map((x, j) => (x.hueco ? <span key={j} className="hueco">{x.texto}</span> : x.texto))}</pre>}
      {children}
    </div>
  );
}
