"use client";
// Ruta de fases + rejilla de módulos con filtro por fase y progreso del alumno.
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { porcentaje, useCompletadas } from "@/components/Progreso";
import { clasesDe, type Fase, type Modulo } from "@/lib/tipos";

type Props = { fases: Fase[]; bonus: Modulo[] };

function Tarjeta({ m, pct, indice }: { m: Modulo; pct: number; indice: number }) {
  const href = m.enlace ?? `/classroom/${m.slug}`;
  const meta = m.fase === null ? `Bonus · ${m.semanas}` : `Fase ${m.fase} · ${m.semanas}`;
  return (
    <Link href={href} className="mod glass aparece" style={{ animationDelay: `${indice * 35}ms` }}>
      <div className="mod-img">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={m.portada} alt="" loading={indice < 6 ? "eager" : "lazy"} width={640} height={360} />
        <span className={`tipo${m.estado === "nuevo" ? " nuevo" : ""}`}>{m.estado === "nuevo" ? "Nuevo" : "Disponible"}</span>
        {pct === 100 && (
          <span className="hecho" aria-label="Módulo completado">
            <Icon nombre="check" />
          </span>
        )}
      </div>
      <div className="mod-txt">
        <span className="mono">{m.codigo}</span>
        <h3>{m.titulo}</h3>
        <span className="meta">
          {meta} · {m.totalClases} clases
        </span>
        <div className="mod-pie">
          <div className="barra">
            <div style={{ width: `${pct}%` }} />
          </div>
          <b>{pct}%</b>
        </div>
      </div>
    </Link>
  );
}

export function Modulos({ fases, bonus }: Props) {
  const [filtro, setFiltro] = useState<number | null>(null);
  const completadas = useCompletadas();
  const visibles = fases.filter((f) => filtro === null || f.fase === filtro).flatMap((f) => f.modulos);
  const pct = (m: Modulo) => porcentaje(completadas, m.slug, clasesDe(m).length);

  return (
    <>
      <div className="titulo-sec primero">
        <div>
          <span className="mono">Módulos</span>
          <h2>{filtro === null ? "Todo el programa" : `Fase ${filtro}`}</h2>
        </div>
        <div className="chips">
          <button type="button" className="chip" aria-pressed={filtro === null} onClick={() => setFiltro(null)}>
            Todos<span>{fases.reduce((n, f) => n + f.modulos.length, 0)}</span>
          </button>
          {fases.map((f) => (
            <button type="button" key={f.fase} className="chip" aria-pressed={filtro === f.fase} onClick={() => setFiltro(f.fase)}>
              Fase {f.fase}
              <span>{f.modulos.length}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="mod-grid" key={filtro ?? "todos"}>
        {visibles.map((m, i) => (
          <Tarjeta key={m.slug} m={m} pct={pct(m)} indice={i} />
        ))}
        {filtro === null && bonus.map((m, i) => <Tarjeta key={m.slug} m={m} pct={0} indice={visibles.length + i} />)}
      </div>
    </>
  );
}
