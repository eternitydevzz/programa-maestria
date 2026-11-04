"use client";
// Líderes de la Comunidad (boceto comunidad-composer.html, aprobado por Cristian el 4 nov): podio con las 3 primeras fotos,
// debajo el 4.º y el 5.º, y la fila «Tú» aunque no estés arriba. Pestañas «30 días» y «Siempre» (ranking('30d') y
// ranking('siempre'), ya leídos en el servidor: cambiar de pestaña no vuelve a pedir nada).
import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/comunidad/Feed";
import { iniciales, type Lider, type ListaLideres } from "@/lib/comunidad/comunidad";

const autor = (l: Lider) => ({ nombre: l.yo ? "Tú" : l.nombre, iniciales: iniciales(l.nombre), nivel: 0, color: "", foto: l.foto });

// verRanking: el enlace al Ranking, solo si lo ve (engranaje de secciones)
export function Lideres({ treinta, siempre, verRanking }: { treinta: ListaLideres; siempre: ListaLideres; verRanking: boolean }) {
  const [periodo, setPeriodo] = useState<"30d" | "siempre">("30d");
  const { primeros, yo } = periodo === "30d" ? treinta : siempre;
  // El podio, con el 1.º en el centro: 2.º · 1.º · 3.º (si hay menos de 3, solo los que haya)
  const podio = [primeros[1], primeros[0], primeros[2]].filter((l): l is Lider => Boolean(l));
  const resto = primeros.slice(3);
  const yoFuera = yo && !primeros.some((l) => l.yo) ? yo : null;
  return (
    <section className="pd-vidrio lideres-c">
      <div className="lid-cab">
        <b>Líderes</b>
        <div className="grupo-mini" role="group" aria-label="Periodo">
          <button type="button" aria-pressed={periodo === "30d"} onClick={() => setPeriodo("30d")}>30 días</button>
          <button type="button" aria-pressed={periodo === "siempre"} onClick={() => setPeriodo("siempre")}>Siempre</button>
        </div>
      </div>
      {podio.length > 0 ? (
        <div className="podio">
          {podio.map((l) => (
            <div key={`${l.puesto}-${l.nombre}`} className={`p${l.puesto}${l.yo ? " soy-yo" : ""}`}>
              <Avatar autor={autor(l)} grande />
              <em>{l.puesto}</em>
              <b>{l.yo ? "Tú" : l.nombre}</b>
              <small>+{l.puntos}</small>
            </div>
          ))}
        </div>
      ) : (
        <p className="vacio-c">{periodo === "30d" ? "Todavía no hay puntos este mes." : "Todavía no hay puntos."} Completa clases y entregables para salir aquí.</p>
      )}
      {(resto.length > 0 || yoFuera) && (
        <ol className="resto-c">
          {[...resto, ...(yoFuera ? [yoFuera] : [])].map((l) => (
            <li key={`${l.puesto}-${l.nombre}`} className={l.yo ? "soy-yo" : undefined}>
              <span className="n">{l.puesto}</span>
              <Avatar autor={autor(l)} chico />
              <span className="nom">{l.yo ? "Tú" : l.nombre}</span>
              <b>+{l.puntos}</b>
            </li>
          ))}
        </ol>
      )}
      {verRanking && <Link className="ver-ranking" href="/ranking">Ver el ranking completo →</Link>}
    </section>
  );
}
