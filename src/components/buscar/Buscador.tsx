"use client";
// Buscador global de la cabecera (Fase 6 · A3b). Lo coloca el director en la cabecera (contrato 3). Como la maqueta
// (marca.js): en escritorio, la píldora «Buscar clases, recursos y sistemas» con «/»; en móvil, la lupa redonda. Abre el
// popup de la marca (Modal de ui/) con los resultados por grupos. buscar() ya oculta lo que el alumno no tiene abierto.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";
import { Modal } from "@/components/ui/Modal";
import { buscarTodo, type Encontrado } from "@/lib/acciones/buscar";

const GRUPOS: [Encontrado["tipo"], string][] = [["clase", "Clases"], ["recurso", "Biblioteca"], ["sistema", "Sistemas"]];

export function Buscador() {
  const [abierto, setAbierto] = useState(false);
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Encontrado[] | null>(null);
  const [aviso, setAviso] = useState("");
  const [buscando, setBuscando] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);

  // «/» abre el buscador (como en la Biblioteca), salvo si ya se está escribiendo en otro campo
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key === "/" && !abierto && !t?.closest("input, textarea, select, [contenteditable]")) { e.preventDefault(); setAbierto(true); }
    };
    addEventListener("keydown", tecla);
    return () => removeEventListener("keydown", tecla);
  }, [abierto]);
  useEffect(() => { if (abierto) setTimeout(() => entrada.current?.focus(), 30); }, [abierto]);

  // Busca 300 ms después de dejar de escribir; una respuesta vieja no pisa a una nueva
  useEffect(() => {
    const texto = q.trim();
    if (texto.length < 2) return; // con menos de 2 letras no se busca (y no se pinta nada: ver «corto»)
    let vivo = true;
    const t = setTimeout(async () => {
      setBuscando(true);
      const r = await buscarTodo(texto).catch(() => null);
      if (!vivo) return;
      setBuscando(false);
      if (!r?.ok) { setRes(null); setAviso(r?.error.mensaje ?? "Sin conexión. Prueba de nuevo."); return; }
      setAviso("");
      setRes(r.datos);
    }, 300);
    return () => { vivo = false; clearTimeout(t); };
  }, [q]);

  const corto = q.trim().length < 2;
  const cerrar = () => setAbierto(false);
  return (
    <div className="buscador-global">
      <button type="button" className="bg-pildora" onClick={() => setAbierto(true)}>
        <Icon nombre="buscar" /><span>Buscar clases, recursos y sistemas</span><kbd>/</kbd>
      </button>
      <button type="button" className="redondo bg-lupa" aria-label="Buscar" onClick={() => setAbierto(true)}><Icon nombre="buscar" /></button>
      {/* Al body: la cabecera tiene backdrop-filter y encerraba el popup (position: fixed) en su caja (medido a 390 px: 60 px de alto) */}
      {abierto && createPortal(<div className="buscador-global">
      <Modal abierto={abierto} onCerrar={cerrar} etiquetadoPor="bg-titulo">
        <div className="bg-pop">
          <h3 id="bg-titulo">Buscar en <b>Código Maestria</b></h3>
          <label className="buscar">
            <Icon nombre="buscar" />
            <input ref={entrada} type="search" value={q} maxLength={100} placeholder="Una palabra de una clase, una guía, un sistema…" aria-label="Qué buscas" onChange={(e) => setQ(e.target.value)} />
          </label>
          {!corto && buscando && <p className="bg-nota" role="status">Buscando…</p>}
          {!corto && aviso && <p className="bg-nota" role="alert">{aviso}</p>}
          {!corto && res && !res.length && !buscando && <p className="bg-nota">No hay nada con «{q.trim()}». Prueba con otra palabra.</p>}
          {!corto && res && GRUPOS.map(([tipo, nombre]) => {
            const de = res.filter((r) => r.tipo === tipo);
            if (!de.length) return null;
            return (
              <section key={tipo} className="bg-grupo">
                <span className="mono">{nombre} · {de.length}</span>
                {de.map((r) => (
                  <Link key={r.enlace} href={r.enlace} className="bg-res glass" onClick={cerrar}>
                    <b>{r.titulo}</b>
                    {r.fragmento && <span>{r.fragmento}</span>}
                  </Link>
                ))}
              </section>
            );
          })}
        </div>
      </Modal>
      </div>, document.body)}
    </div>
  );
}
