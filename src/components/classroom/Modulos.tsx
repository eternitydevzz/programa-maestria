"use client";
// Classroom (maquetas/classroom-v2.html, aprobada por Cristian el 2 nov): «Continúa donde lo dejaste» y «Tu avance»
// arriba, los módulos abiertos en tarjetas con su estado y «x de y», y los que llegan en una lista con la fecha en que
// se abren. Sin filtros por fase ni buscador propio (arriba ya está el general; Cristian, 2 nov).
// Candado de plan (Club): candado + «Incluido en el programa completo» y, al pulsar, el popup de subir de plan (§7.4).
// Módulo sin clases: «Próximamente».
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { useSubirPlan } from "@/components/planes/PopupSubirPlan";
import { BarraProgreso } from "@/components/ui/BarraProgreso";
import { Candado } from "@/components/ui/Candado";
import { EditorModulo, NuevoModulo, type Edicion } from "./EditorModulo";
import { Etiqueta } from "@/components/ui/Etiqueta";
import type { ModuloTarjeta } from "@/lib/datos/programa";

type Props = { modulos: ModuloTarjeta[]; club: boolean; hoy: string; edicion?: Edicion | null };

const dia = (f: string) => new Date(`${f}T00:00:00`);
const diasEntre = (desde: string, hasta: string) => Math.round((dia(hasta).getTime() - dia(desde).getTime()) / 86_400_000);
// «dom 8 nov» → «Dom 8 nov» (solo la primera letra en mayúscula: los meses van en minúscula)
const fechaCorta = (f: string) => dia(f).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "").replace(",", "").replace(/^./, (l) => l.toUpperCase());
const fechaLarga = (f: string) => dia(f).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
const enDias = (n: number) => (n <= 0 ? "hoy" : n === 1 ? "mañana" : `en ${n} días`);
const pctDe = (m: ModuloTarjeta) => (m.clasesPlan ? Math.round((m.hechas / m.clasesPlan) * 100) : 0);
const enlaceClase = (m: ModuloTarjeta, num: string | null) => `/classroom/${m.slug}${num ? `/${num}` : ""}`;

function Tarjeta({ m, club, hoy, indice, edicion }: { m: ModuloTarjeta; club: boolean; hoy: string; indice: number; edicion?: Edicion | null }) {
  const { abrir } = useSubirPlan();
  const sistemas = m.slug === "maestria-systems";
  const proximamente = m.clasesTotal === 0;
  const candadoPlan = club && sistemas;
  const pct = pctDe(m);
  const nuevo = m.abre && diasEntre(m.abre, hoy) >= 0 && diasEntre(m.abre, hoy) < 7 && m.orden > 6;
  const href = candadoPlan ? undefined : enlaceClase(m, m.siguienteClase?.num ?? m.primeraClase);
  const meta = proximamente ? "Nuevo módulo" : [m.codigo, `${m.clasesTotal} clases`].filter(Boolean).join(" · ");
  const oculto = edicion?.modulos[m.id]?.oculto;
  const estado = oculto ? <span className="estado"><i />Oculto</span>
    : proximamente ? null
    : candadoPlan ? null
    : pct === 100 ? <span className="estado hecho"><i />Completado</span>
    : m.hechas > 0 ? <span className="estado curso"><i />En curso</span>
    : nuevo ? <span className="estado curso"><i />Nuevo</span>
    : <span className="estado"><i />Sin empezar</span>;
  const accion = sistemas ? (club ? "Ver qué incluye" : "Ver los 9 sistemas") : pct === 100 ? "Repasar" : m.hechas > 0 ? "Continuar" : "Empezar";

  const contenido = (
    <>
      <div className={`img${candadoPlan ? " con-candado" : ""}`}>
        {m.portada ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={m.portada} alt="" loading={indice < 6 ? "eager" : "lazy"} width={640} height={360} />
        ) : (
          <div className="portada-texto">{m.titulo}</div>
        )}
        {estado}
        {proximamente && <span className="estado"><i />Próximamente</span>}
        {m.borrador && <Etiqueta className="etq borrador">Borrador</Etiqueta>}
        {candadoPlan && <Candado motivo="plan" />}
      </div>
      <div className="cuerpo">
        <span className="meta">{meta}</span>
        <h3>{m.titulo}</h3>
        {proximamente ? (
          <p className="incl">Las clases están en camino: te avisamos cuando salgan.</p>
        ) : (
          <>
            {club && !sistemas && m.clasesPlan < m.clasesTotal && <p className="incl">{m.clasesPlan} de {m.clasesTotal} episodios incluidos</p>}
            {!candadoPlan && m.clasesPlan > 0 && (
              <div className="pie">
                <span><b>{m.hechas}</b> de {m.clasesPlan}</span>
                <BarraProgreso valor={pct} etiqueta={`Progreso de ${m.titulo}`} />
                {pct}%
              </div>
            )}
            <span className="ir">{accion}<Icon nombre="derecha" /></span>
          </>
        )}
      </div>
    </>
  );
  const clase = "mod glass tarjeta aparece";
  const estilo = { animationDelay: `${indice * 35}ms` };
  const tarjeta = candadoPlan ? (
    <button type="button" className={clase} style={estilo} onClick={() => abrir(m.titulo)}>{contenido}</button>
  ) : href && !proximamente ? (
    <Link href={href} className={clase} style={estilo}>{contenido}</Link>
  ) : (
    <div className={clase} style={estilo}>{contenido}</div>
  );
  // El equipo (editor y admin) ve además el botón de editar (fuera del enlace: un botón no puede ir dentro de otro)
  if (!edicion) return tarjeta;
  return (
    <div className="mod-caja">
      {tarjeta}
      <EditorModulo m={m} edicion={edicion} />
    </div>
  );
}

// Módulo que todavía no se ha abierto: una fila con su fecha (sustituye a la tarjeta con solo el candado del 30 oct)
function Fila({ m, hoy, primera, edicion }: { m: ModuloTarjeta; hoy: string; primera: boolean; edicion?: Edicion | null }) {
  const dias = m.abre ? diasEntre(hoy, m.abre) : null;
  const fila = (
    <div className={`fila-mod glass tarjeta${primera ? " siguiente" : ""}`}>
      <div className="min">
        {m.portada ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={m.portada} alt="" loading="lazy" width={224} height={126} />
        ) : (
          <div className="portada-texto" />
        )}
        <Icon nombre="candado" />
      </div>
      <div>
        <div className="meta">{m.codigo} · {m.clasesTotal} clases</div>
        <h3>{m.titulo}</h3>
        {m.borrador && <Etiqueta className="borrador">Borrador</Etiqueta>}
      </div>
      <div className="cuando">
        {m.abre ? <><b>{fechaCorta(m.abre)}</b>{enDias(dias ?? 0)}</> : <b>Próximamente</b>}
      </div>
    </div>
  );
  if (!edicion) return fila;
  return (
    <div className="mod-caja">
      {fila}
      <EditorModulo m={m} edicion={edicion} />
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
        <p>Todos los directos grabados, por tipo y por módulo.</p>
      </div>
      <span className={club ? "btn" : "btn-sec"}>{club ? "Ver qué incluye →" : "Ver grabaciones →"}</span>
    </>
  );
  return club ? (
    <button type="button" className="bonus glass tarjeta" onClick={() => abrir(m.titulo)}>{dentro}</button>
  ) : (
    <Link href={m.enlace ?? "/calendario"} className="bonus glass tarjeta">{dentro}</Link>
  );
}

const FILAS_AL_ENTRAR = 5;

export function Modulos({ modulos, club, hoy, edicion }: Props) {
  const [todas, setTodas] = useState(false);
  const normales = modulos.filter((m) => !m.esBonus);
  const cerrado = (m: ModuloTarjeta) => !m.abierto && m.clasesTotal > 0;
  const abiertos = normales.filter((m) => !cerrado(m));
  const cerrados = normales.filter(cerrado).sort((a, b) => (a.abre ?? "9").localeCompare(b.abre ?? "9") || a.orden - b.orden);
  const bonus = modulos.filter((m) => m.esBonus);

  // «Continúa donde lo dejaste»: el primer módulo empezado y sin terminar; si no hay, el primero que tenga clases
  const conClases = abiertos.filter((m) => m.siguienteClase && !(club && m.slug === "maestria-systems")).sort((a, b) => a.orden - b.orden);
  const seguir = conClases.find((m) => m.hechas > 0) ?? conClases[0] ?? null;
  const hechas = normales.reduce((n, m) => n + (m.abierto ? m.hechas : 0), 0);
  const total = normales.reduce((n, m) => n + m.clasesPlan, 0);
  const prox = cerrados.find((m) => m.abre);

  return (
    <>
      <section className="cabecera">
        <span className="mono">Classroom · {normales.length} módulos</span>
        <h1>
          Tu programa, <em>un módulo cada semana</em>
        </h1>
        <p>Cada semana se abre un módulo nuevo y te avisamos por email cuando llega.</p>
      </section>

      <section className={`seguir${seguir ? "" : " solo"}`}>
        {seguir?.siguienteClase && (
          <Link className="continuar" href={enlaceClase(seguir, seguir.siguienteClase.num)}>
            <div className="min">
              {seguir.portada ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={seguir.portada} alt="" width={480} height={270} />
              ) : (
                <div className="portada-texto">{seguir.titulo}</div>
              )}
              <span className="play"><Icon nombre="play" /></span>
            </div>
            <div>
              <span className="mono">{seguir.hechas > 0 ? "Continúa donde lo dejaste" : "Empieza por aquí"} · {seguir.codigo} · Clase {seguir.siguienteClase.num} de {String(seguir.clasesPlan).padStart(2, "0")}</span>
              <h2>{seguir.siguienteClase.titulo}</h2>
              <p>{seguir.titulo}</p>
              <div className="fila">
                <BarraProgreso valor={pctDe(seguir)} etiqueta={`Progreso de ${seguir.titulo}`} />
                <small>{seguir.hechas} de {seguir.clasesPlan}</small>
                <span className="btn blanco">{seguir.hechas > 0 ? "Continuar" : "Empezar"} →</span>
              </div>
            </div>
          </Link>
        )}
        <div className="resumen glass tarjeta">
          <span className="mono">Tu avance</span>
          <div className="dato"><span className="ico-c cielo"><Icon nombre="classroom" /></span><b>{hechas}</b><span>de {total} clases vistas</span></div>
          <div className="dato"><span className="ico-c"><Icon nombre="capas" /></span><b>{abiertos.length}</b><span>módulos abiertos{cerrados.length ? ` · ${cerrados.length} por llegar` : ""}</span></div>
          {prox?.abre && (
            <div className="prox">
              <span className="ico-c brillo"><Icon nombre="calendario" /></span>
              <span><b>{prox.codigo} · {prox.titulo}</b> se abre el {fechaLarga(prox.abre)} ({enDias(diasEntre(hoy, prox.abre))})</span>
            </div>
          )}
        </div>
      </section>

      {abiertos.length > 0 && (
        <>
          <div className="grupo-tit"><h2>Abiertos</h2><p>{abiertos.length} {abiertos.length === 1 ? "módulo" : "módulos"}</p></div>
          <section className="rejilla">
            {abiertos.map((m, i) => (
              <Tarjeta key={m.slug} m={m} club={club} hoy={hoy} indice={i} edicion={edicion} />
            ))}
            {edicion && <NuevoModulo />}
          </section>
        </>
      )}

      {cerrados.length > 0 && (
        <>
          <div className="grupo-tit"><h2>Próximas semanas</h2><p>{cerrados.length} {cerrados.length === 1 ? "módulo" : "módulos"} · se abre uno cada semana</p></div>
          <section className="lista-mods">
            {(todas ? cerrados : cerrados.slice(0, FILAS_AL_ENTRAR)).map((m, i) => (
              <Fila key={m.slug} m={m} hoy={hoy} primera={i === 0} edicion={edicion} />
            ))}
          </section>
          {!todas && cerrados.length > FILAS_AL_ENTRAR && (
            <div className="ver-mas"><button type="button" className="btn-sec" onClick={() => setTodas(true)}>Ver los {cerrados.length} →</button></div>
          )}
        </>
      )}

      {bonus.map((m) => (
        <Bonus key={m.slug} m={m} club={club} />
      ))}
    </>
  );
}
