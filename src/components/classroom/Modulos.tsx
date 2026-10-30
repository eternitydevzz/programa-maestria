"use client";
// Rejilla de módulos con filtro por fase. Datos de la base de datos (con el drip y el plan del alumno).
// Candado de tiempo: solo el candado en el centro, sin texto. Candado de plan (Club): candado + «Incluido en el
// programa completo» pequeño debajo (Cristian, 30 oct), y al pulsarla abre el popup de subir de plan (§7.4).
// Módulo sin clases: «Próximamente».
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { useSubirPlan } from "@/components/planes/PopupSubirPlan";
import { BarraProgreso } from "@/components/ui/BarraProgreso";
import { BuscadorSeccion, coincide } from "@/components/ui/BuscadorSeccion";
import { Candado } from "@/components/ui/Candado";
import { Engranaje } from "./Engranaje";
import { Chip, Chips } from "@/components/ui/Chips";
import { Etiqueta } from "@/components/ui/Etiqueta";
import { TituloSeccion } from "@/components/ui/TituloSeccion";
import type { ModuloTarjeta } from "@/lib/datos/programa";

type Props = { modulos: ModuloTarjeta[]; club: boolean; hoy: string };

function diasDesde(fecha: string, hoy: string) {
  return Math.round((new Date(`${hoy}T00:00:00`).getTime() - new Date(`${fecha}T00:00:00`).getTime()) / 86_400_000);
}

function Tarjeta({ m, club, hoy, indice }: { m: ModuloTarjeta; club: boolean; hoy: string; indice: number }) {
  const { abrir } = useSubirPlan();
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
        {nuevo && <Etiqueta className="nuevo">Nuevo</Etiqueta>}
        {proximamente && <Etiqueta>Próximamente</Etiqueta>}
        {m.borrador && <Etiqueta className="borrador">Borrador</Etiqueta>}
        {pct === 100 && (
          <span className="hecho" aria-label="Módulo completado">
            <Icon nombre="check" />
          </span>
        )}
        {candadoTiempo && !candadoPlan && <Candado motivo="tiempo" />}
        {candadoPlan && <Candado motivo="plan" />}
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
            <BarraProgreso valor={pct} etiqueta={`Progreso de ${m.titulo}`} />
            <b>{pct}%</b>
          </div>
        )}
      </div>
    </>
  );
  const clase = `mod glass aparece${candadoTiempo ? " bloq" : ""}`;
  const estilo = { animationDelay: `${indice * 35}ms` };
  const tarjeta = candadoPlan ? (
    <button type="button" className={clase} style={estilo} onClick={() => abrir(m.titulo)}>
      {contenido}
    </button>
  ) : href ? (
    <Link href={href} className={clase} style={estilo}>
      {contenido}
    </Link>
  ) : (
    <div className={clase} style={estilo}>
      {contenido}
    </div>
  );
  // El equipo ve además el engranaje (fuera del enlace: un botón no puede ir dentro de otro enlace)
  if (!m.desbloqueo || m.esBonus) return tarjeta;
  return (
    <div className="mod-caja">
      {tarjeta}
      <Engranaje moduloId={m.id} titulo={m.titulo} d={m.desbloqueo} borrador={m.borrador} />
    </div>
  );
}

export function Modulos({ modulos, club, hoy }: Props) {
  const [filtro, setFiltro] = useState<number | null>(null);
  const [busca, setBusca] = useState("");
  const fases = [...new Set(modulos.map((m) => m.fase).filter((f): f is number => f !== null))].sort((a, b) => a - b);
  const normales = modulos.filter((m) => !m.esBonus);
  const buscable = (m: ModuloTarjeta) => `${m.codigo} ${m.titulo}`;
  const visibles = normales.filter((m) => (filtro === null || m.fase === filtro) && coincide(buscable(m), busca));
  const bonus = modulos.filter((m) => m.esBonus && filtro === null && coincide(buscable(m), busca));

  return (
    <>
      <TituloSeccion
        primero
        mono="Módulos"
        titulo={filtro === null ? "Todo el programa" : `Fase ${filtro}`}
        extra={
          <Chips etiqueta="Filtrar por fase">
            <Chip activo={filtro === null} contador={normales.length} onClick={() => setFiltro(null)}>
              Todos
            </Chip>
            {fases.map((f) => (
              <Chip key={f} activo={filtro === f} contador={normales.filter((m) => m.fase === f).length} onClick={() => setFiltro(f)}>
                Fase {f}
              </Chip>
            ))}
          </Chips>
        }
      />
      <BuscadorSeccion valor={busca} onCambio={setBusca} placeholder="Buscar un módulo" sinResultados={!visibles.length && !bonus.length} />
      <div className="mod-grid" key={filtro ?? "todos"}>
        {visibles.map((m, i) => (
          <Tarjeta key={m.slug} m={m} club={club} hoy={hoy} indice={i} />
        ))}
        {bonus.map((m, i) => <Tarjeta key={m.slug} m={m} club={club} hoy={hoy} indice={visibles.length + i} />)}
      </div>
    </>
  );
}
