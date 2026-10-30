"use client";
// «Ahora / Nuevo» de un bloque de «Generar con IA» (maqueta panel-contenido.html): a la izquierda lo que hay, con lo que
// se va tachado; a la derecha lo que propone la IA, con lo nuevo marcado. Todo como texto (React lo escapa: sin HTML).
import type { Trozo } from "@/lib/ia/diferencias";

export function Diferencias({ trozos, modo }: { trozos: Trozo[]; modo: "texto" | "lineas" }) {
  const lado = (quita: Trozo["tipo"], marca: Trozo["tipo"]) => {
    const vis = trozos.filter((t) => t.tipo !== quita);
    if (!vis.length) return <p className="dif-vacio">(vacío)</p>;
    const pinta = (t: Trozo, i: number) => (t.tipo === marca ? <mark key={i} className={`dif-${marca}`}>{t.texto}</mark> : <span key={i}>{t.texto}</span>);
    return modo === "texto" ? <p className="dif-texto">{vis.map(pinta)}</p> : <ul className="dif-lineas">{vis.map((t, i) => <li key={i}>{pinta(t, i)}</li>)}</ul>;
  };
  return (
    <div className="dif">
      <div className="antes"><span className="mono">Ahora</span>{lado("mas", "menos")}</div>
      <div className="nuevo-b"><span className="mono">Nuevo</span>{lado("menos", "mas")}</div>
    </div>
  );
}
