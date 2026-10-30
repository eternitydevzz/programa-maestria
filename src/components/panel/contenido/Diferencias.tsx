"use client";
// «Ahora / Nuevo» de un bloque de «Generar con IA» (maqueta panel-contenido.html): a la izquierda lo que hay, con lo que
// se va tachado; a la derecha lo que propone la IA, con lo nuevo marcado. Todo como texto (React lo escapa: sin HTML).
import { ladoDe, type Trozo } from "@/lib/ia/diferencias";

export function Diferencias({ trozos, modo }: { trozos: Trozo[]; modo: "texto" | "lineas" }) {
  const lado = (cual: "antes" | "nuevo") => {
    const marca = cual === "antes" ? "menos" : "mas";
    // En texto, los cambios seguidos (con sus espacios) salen en una sola marca (entrega 4: antes salía a trozos)
    const vis = modo === "texto" ? ladoDe(trozos, cual) : trozos.filter((t) => t.tipo === "igual" || t.tipo === marca);
    if (!vis.length) return <p className="dif-vacio">(vacío)</p>;
    const pinta = (t: Trozo, i: number) => (t.tipo === marca ? <mark key={i} className={`dif-${marca}`}>{t.texto}</mark> : <span key={i}>{t.texto}</span>);
    return modo === "texto" ? <p className="dif-texto">{vis.map(pinta)}</p> : <ul className="dif-lineas">{vis.map((t, i) => <li key={i}>{pinta(t, i)}</li>)}</ul>;
  };
  return (
    <div className="dif">
      <div className="antes"><span className="mono">Ahora</span>{lado("antes")}</div>
      <div className="nuevo-b"><span className="mono">Nuevo</span>{lado("nuevo")}</div>
    </div>
  );
}
