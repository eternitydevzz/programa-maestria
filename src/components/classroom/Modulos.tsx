"use client";
// Rejilla de módulos con filtro por fase. Datos de la base de datos (con el drip y el plan del alumno).
// Candado de tiempo: solo el candado en el centro, sin texto. Candado de plan (Club): candado + «Incluido en el
// programa completo» pequeño debajo (Cristian, 30 oct), y al pulsarla abre el popup de subir de plan (§7.4).
// Módulo sin clases: «Próximamente». Marcado como maquetas/classroom.html: cabecera, filtros y buscador, «Abiertos»,
// «Próximas semanas» (candado de tiempo) y el bonus en una tarjeta ancha.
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
import type { ModuloTarjeta } from "@/lib/datos/programa";

type Props = { modulos: ModuloTarjeta[]; club: boolean; hoy: string };

function diasDesde(fecha: string, hoy: string) {
  return Math.round((new Date(`${hoy}T00:00:00`).getTime() - new Date(`${fecha}T00:00:00`).getTime()) / 86_400_000);
}

function Tarjeta({ m, club, hoy, indice }: { m: ModuloTarjeta; club: boolean; hoy: string; indice: number }) {
  const { abrir } = useSubirPlan();
  const sistemas = m.slug === "maestria-systems";
  const proximamente = m.clasesTotal === 0;
  const candadoPlan = club && sistemas;
  const candadoTiempo = !m.abierto && !proximamente;
  const nuevo = m.abierto && m.abre && diasDesde(m.abre, hoy) >= 0 && diasDesde(m.abre, hoy) < 7 && m.orden > 6;
  const pct = m.clasesPlan ? Math.round((m.hechas / m.clasesPlan) * 100) : 0;
  const href = candadoTiempo || candadoPlan ? undefined : `/classroom/${m.slug}${m.primeraClase ? `/${m.primeraClase}` : ""}`;
  const meta = proximamente ? "Nuevo módulo" : [m.codigo, m.fase !== null ? `Fase ${m.fase}` : null, `${m.clasesTotal} clases`].filter(Boolean).join(" · ");
  const incl = proximamente
    ? "Las clases de este módulo están en camino."
    : sistemas
      ? club ? null : "9 sistemas listos para instalar"
      : club ? `${m.clasesPlan} de ${m.clasesTotal} episodios incluidos` : null;

  const contenido = (
    <>
      <div className={`img${candadoPlan ? " con-candado" : ""}`}>
        {m.portada ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={m.portada} alt="" loading={indice < 6 ? "eager" : "lazy"} width={640} height={360} />
        ) : (
          <div className="portada-texto">{m.titulo}</div>
        )}
        {nuevo && <Etiqueta className="etq nuevo">Nuevo</Etiqueta>}
        {proximamente && <Etiqueta className="etq gris">Próximamente</Etiqueta>}
        {m.borrador && <Etiqueta className="etq borrador">Borrador</Etiqueta>}
        {pct === 100 && (
          <span className="hecho" aria-label="Módulo completado">
            <Icon nombre="check" />
          </span>
        )}
        {candadoTiempo && !candadoPlan && <Candado motivo="tiempo" />}
        {candadoPlan && <Candado motivo="plan" />}
      </div>
      <div className="cuerpo">
        <span className="meta">{meta}</span>
        <h3>{m.titulo}</h3>
        {incl && <p className="incl">{incl}</p>}
        {!candadoTiempo && m.clasesPlan > 0 && (
          <div className="pct">
            <BarraProgreso valor={pct} etiqueta={`Progreso de ${m.titulo}`} />
            {pct}%
          </div>
        )}
      </div>
    </>
  );
  const clase = `mod glass tarjeta aparece${candadoTiempo ? " bloq" : ""}`;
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
  if (!m.desbloqueo) return tarjeta;
  return (
    <div className="mod-caja">
      {tarjeta}
      <Engranaje moduloId={m.id} titulo={m.titulo} d={m.desbloqueo} borrador={m.borrador} />
    </div>
  );
}

// Bonus (grabaciones de los directos): tarjeta ancha con portada, texto y botón. En el Club, candado de plan y popup.
function Bonus({ m, club }: { m: ModuloTarjeta; club: boolean }) {
  const { abrir } = useSubirPlan();
  const dentro = (
    <>
      <div className={`b1-img${club ? " con-candado" : ""}`}>
        {m.portada ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={m.portada} alt="" loading="lazy" width={640} height={360} />
        ) : (
          <div className="portada-texto">{m.titulo}</div>
        )}
        {club && <Candado motivo="plan" />}
      </div>
      <div>
        <span className="mono">Bonus · {m.codigo}</span>
        <h3>{m.titulo}</h3>
      </div>
      <span className={club ? "btn" : "btn-sec"}>{club ? "Ver qué incluye →" : "Ver grabaciones →"}</span>
    </>
  );
  return club ? (
    <button type="button" className="bonus glass tarjeta" onClick={() => abrir(m.titulo)}>
      {dentro}
    </button>
  ) : (
    <Link href={m.enlace ?? "/calendario"} className="bonus glass tarjeta">
      {dentro}
    </Link>
  );
}

type Filtro = number | "sin" | null;

export function Modulos({ modulos, club, hoy }: Props) {
  const [filtro, setFiltro] = useState<Filtro>(null);
  const [busca, setBusca] = useState("");
  const normales = modulos.filter((m) => !m.esBonus);
  const fases = [...new Set(normales.map((m) => m.fase).filter((f): f is number => f !== null))].sort((a, b) => a - b);
  const sinFase = normales.filter((m) => m.fase === null).length;
  const buscable = (m: ModuloTarjeta) => `${m.codigo} ${m.titulo}`;
  const pasa = (m: ModuloTarjeta) => (filtro === null || (filtro === "sin" ? m.fase === null : m.fase === filtro)) && coincide(buscable(m), busca);
  const visibles = normales.filter(pasa);
  const cerrado = (m: ModuloTarjeta) => !m.abierto && m.clasesTotal > 0;
  const abiertos = visibles.filter((m) => !cerrado(m));
  const cerrados = visibles.filter(cerrado);
  const bonus = modulos.filter((m) => m.esBonus && filtro === null && coincide(buscable(m), busca));

  return (
    <>
      <section className="cabecera">
        <div>
          <span className="mono">Classroom · {normales.length} módulos</span>
          <h1>
            Tu programa, <em>un módulo cada semana</em>
          </h1>
          <p>Los 6 primeros se abrieron el primer día y, desde entonces, uno nuevo cada semana. Te avisamos por email cuando se abre el siguiente.</p>
        </div>
      </section>

      <div className="herr">
        <Chips etiqueta="Filtrar por fase">
          <Chip activo={filtro === null} contador={normales.length} onClick={() => setFiltro(null)}>
            Todos
          </Chip>
          {fases.map((f) => (
            <Chip key={f} activo={filtro === f} contador={normales.filter((m) => m.fase === f).length} onClick={() => setFiltro(f)}>
              Fase {f}
            </Chip>
          ))}
          {sinFase > 0 && (
            <Chip activo={filtro === "sin"} contador={sinFase} onClick={() => setFiltro("sin")}>
              Sin fase
            </Chip>
          )}
        </Chips>
        <BuscadorSeccion valor={busca} onCambio={setBusca} placeholder="Buscar un módulo" />
      </div>
      {!visibles.length && !bonus.length && <p className="sin-resultados-seccion" role="status">No hay nada con esa palabra en esta sección.</p>}

      {abiertos.length > 0 && (
        <>
          <div className="grupo-tit">
            <span className="tipo verde">Abiertos · {abiertos.length}</span>
            <p>Los 6 del primer día y uno por semana</p>
          </div>
          <section className="rejilla" key={`a-${filtro ?? "todos"}`}>
            {abiertos.map((m, i) => (
              <Tarjeta key={m.slug} m={m} club={club} hoy={hoy} indice={i} />
            ))}
          </section>
        </>
      )}
      {cerrados.length > 0 && (
        <>
          <div className="grupo-tit">
            <span className="tipo gris">🔒 Próximas semanas · {cerrados.length}</span>
            <p>Se abre uno cada semana</p>
          </div>
          <section className="rejilla" key={`c-${filtro ?? "todos"}`}>
            {cerrados.map((m, i) => (
              <Tarjeta key={m.slug} m={m} club={club} hoy={hoy} indice={abiertos.length + i} />
            ))}
          </section>
        </>
      )}
      {bonus.map((m) => (
        <Bonus key={m.slug} m={m} club={club} />
      ))}
    </>
  );
}
