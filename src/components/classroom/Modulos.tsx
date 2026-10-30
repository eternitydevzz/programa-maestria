"use client";
// Rejilla de módulos con filtro por fase. Datos de la base de datos (con el drip y el plan del alumno).
// Candado de tiempo: solo el candado en el centro, sin texto. Candado de plan (Club): candado + «Incluido en el
// programa completo» pequeño debajo (Cristian, 30 oct). Módulo sin clases: «Próximamente».
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import type { ModuloTarjeta } from "@/lib/datos/programa";

type Props = { modulos: ModuloTarjeta[]; club: boolean; hoy: string };

function diasDesde(fecha: string, hoy: string) {
  return Math.round((new Date(`${hoy}T00:00:00`).getTime() - new Date(`${fecha}T00:00:00`).getTime()) / 86_400_000);
}

function Tarjeta({ m, club, hoy, indice }: { m: ModuloTarjeta; club: boolean; hoy: string; indice: number }) {
  const sistemas = m.slug === "maestria-systems";
  const proximamente = !m.esBonus && m.clasesTotal === 0;
  const candadoPlan = club && (m.esBonus || sistemas);
  const candadoTiempo = !m.abierto && !proximamente;
  const nuevo = m.abierto && !m.esBonus && m.abre && diasDesde(m.abre, hoy) >= 0 && diasDesde(m.abre, hoy) < 7 && m.orden > 6;
  const pct = m.clasesPlan ? Math.round((m.hechas / m.clasesPlan) * 100) : 0;
  const href = candadoTiempo || candadoPlan ? undefined : m.esBonus ? (m.enlace ?? "/calendario") : `/classroom/${m.slug}`;
  const meta = [m.esBonus ? "Bonus" : m.fase !== null ? `Fase ${m.fase}` : null, `${m.clasesTotal} clases`].filter(Boolean).join(" · ");

  const contenido = (
    <>
      <div className={`mod-img${candadoTiempo || candadoPlan ? " con-candado" : ""}`}>
        {m.portada ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={m.portada} alt="" loading={indice < 6 ? "eager" : "lazy"} width={640} height={360} />
        ) : (
          <div className="portada-texto">{m.titulo}</div>
        )}
        {nuevo && <span className="tipo nuevo">Nuevo</span>}
        {proximamente && <span className="tipo">Próximamente</span>}
        {pct === 100 && (
          <span className="hecho" aria-label="Módulo completado">
            <Icon nombre="check" />
          </span>
        )}
        {candadoTiempo && !candadoPlan && (
          <div className="candado" role="img" aria-label="Módulo cerrado">
            <Icon nombre="candado" />
          </div>
        )}
        {candadoPlan && (
          <div className="candado">
            <Icon nombre="candado" />
            <small>Incluido en el programa completo</small>
          </div>
        )}
      </div>
      <div className="mod-txt">
        <span className="mono">{m.codigo}</span>
        <h3>{m.titulo}</h3>
        <span className="meta">{meta}</span>
        {club && !m.esBonus && !sistemas && m.clasesTotal > 0 && (
          <span className="meta">
            {m.clasesPlan} de {m.clasesTotal} episodios incluidos
          </span>
        )}
        {!m.esBonus && m.clasesPlan > 0 && (
          <div className="mod-pie">
            <div className="barra">
              <div style={{ width: `${pct}%` }} />
            </div>
            <b>{pct}%</b>
          </div>
        )}
      </div>
    </>
  );
  const clase = `mod glass aparece${candadoTiempo ? " bloq" : ""}`;
  const estilo = { animationDelay: `${indice * 35}ms` };
  return href ? (
    <Link href={href} className={clase} style={estilo}>
      {contenido}
    </Link>
  ) : (
    <div className={clase} style={estilo}>
      {contenido}
    </div>
  );
}

export function Modulos({ modulos, club, hoy }: Props) {
  const [filtro, setFiltro] = useState<number | null>(null);
  const fases = [...new Set(modulos.map((m) => m.fase).filter((f): f is number => f !== null))].sort((a, b) => a - b);
  const normales = modulos.filter((m) => !m.esBonus);
  const visibles = normales.filter((m) => filtro === null || m.fase === filtro);
  const bonus = modulos.filter((m) => m.esBonus);

  return (
    <>
      <div className="titulo-sec primero">
        <div>
          <span className="mono">Módulos</span>
          <h2>{filtro === null ? "Todo el programa" : `Fase ${filtro}`}</h2>
        </div>
        <div className="chips">
          <button type="button" className="chip" aria-pressed={filtro === null} onClick={() => setFiltro(null)}>
            Todos<span>{normales.length}</span>
          </button>
          {fases.map((f) => (
            <button type="button" key={f} className="chip" aria-pressed={filtro === f} onClick={() => setFiltro(f)}>
              Fase {f}
              <span>{normales.filter((m) => m.fase === f).length}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="mod-grid" key={filtro ?? "todos"}>
        {visibles.map((m, i) => (
          <Tarjeta key={m.slug} m={m} club={club} hoy={hoy} indice={i} />
        ))}
        {filtro === null && bonus.map((m, i) => <Tarjeta key={m.slug} m={m} club={club} hoy={hoy} indice={visibles.length + i} />)}
      </div>
    </>
  );
}
