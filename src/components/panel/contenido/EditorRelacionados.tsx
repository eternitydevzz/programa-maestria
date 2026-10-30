"use client";
// Relacionados: buscar recursos (copiados de la Biblioteca) y elegir los de esta clase, en orden.
// En la clase salen como «Sigue leyendo» cuando existan las páginas de recursos (Fase 6).
import { useEffect, useState } from "react";
import { buscarRecursos, type RecursoEditor } from "@/lib/acciones/editor-clase";

export function EditorRelacionados({ valor, alCambiar }: { valor: RecursoEditor[]; alCambiar: (v: RecursoEditor[]) => void }) {
  const [q, setQ] = useState("");
  const [resultados, setResultados] = useState<RecursoEditor[]>([]);
  const [aviso, setAviso] = useState("");

  // Busca 300 ms después de dejar de escribir (vacío = los primeros 20)
  useEffect(() => {
    let vivo = true;
    const t = setTimeout(() => {
      buscarRecursos(q).then((r) => {
        if (!vivo) return;
        if (r.ok) { setResultados(r.datos); setAviso(""); } else setAviso(r.error.mensaje);
      }).catch(() => vivo && setAviso("Sin conexión. Inténtalo de nuevo."));
    }, 300);
    return () => { vivo = false; clearTimeout(t); };
  }, [q]);

  const elegidos = new Set(valor.map((r) => r.id));
  const mover = (i: number, paso: -1 | 1) => {
    const j = i + paso;
    if (j < 0 || j >= valor.length) return;
    const n = [...valor];
    [n[i], n[j]] = [n[j], n[i]];
    alCambiar(n);
  };

  return (
    <div className="ed-campos">
      <div className="grupo-campos" role="group" aria-label="En esta clase">
        <b className="leyenda-ed">En esta clase ({valor.length} de 12)</b>
        {!valor.length && <p className="ayuda-ed">Ninguno todavía.</p>}
        {valor.map((r, i) => (
          <div key={r.id} className="ed-archivo">
            <div><span className="tipo">{r.tipo}</span> <b>{r.titulo}</b></div>
            <span className="fila-botones">
              <button type="button" className="btn-sec peque" disabled={i === 0} onClick={() => mover(i, -1)} aria-label="Subir">↑</button>
              <button type="button" className="btn-sec peque" disabled={i === valor.length - 1} onClick={() => mover(i, 1)} aria-label="Bajar">↓</button>
              <button type="button" className="btn-sec peque" onClick={() => alCambiar(valor.filter((x) => x.id !== r.id))}>Quitar</button>
            </span>
          </div>
        ))}
      </div>
      <label className="campo-ed">Buscar recursos
        <input type="search" value={q} maxLength={100} placeholder="Escribe parte del título" onChange={(e) => setQ(e.target.value)} />
      </label>
      {resultados.filter((r) => !elegidos.has(r.id)).map((r) => (
        <div key={r.id} className="ed-archivo">
          <div><span className="tipo">{r.tipo}</span> <b>{r.titulo}</b></div>
          <button type="button" className="btn-sec peque" disabled={valor.length >= 12} onClick={() => alCambiar([...valor, r])}>+ Añadir</button>
        </div>
      ))}
      {aviso && <p className="aviso-ed" role="alert">{aviso}</p>}
      <p className="ayuda-ed">En la clase salen como «Sigue leyendo» cuando lleguen las páginas de recursos de la Biblioteca (Fase 6); hasta entonces se guardan pero no se ven.</p>
    </div>
  );
}
