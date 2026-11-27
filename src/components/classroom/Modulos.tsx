"use client";
// Classroom (maquetas/classroom-v2.html, aprobada por Cristian el 2 nov): «Tu avance» arriba (sin «Continúa donde lo
// dejaste», quitado el 2 nov), los módulos abiertos en tarjetas con su estado y «x de y», y los que llegan en una lista con la fecha en que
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
import { SubirNivel, type FormasDeGanar, type NivelResumen } from "./SubirNivel";
import { Insignia } from "@/components/niveles/Insignia";
import { Etiqueta } from "@/components/ui/Etiqueta";
import type { ModuloTarjeta } from "@/lib/datos/programa";

type Props = { modulos: ModuloTarjeta[]; club: boolean; hoy: string; edicion?: Edicion | null; nivel?: NivelResumen; reglas?: FormasDeGanar["reglas"] };

const dia = (f: string) => new Date(`${f}T00:00:00`);
const diasEntre = (desde: string, hasta: string) => Math.round((dia(hasta).getTime() - dia(desde).getTime()) / 86_400_000);
// «dom 8 nov» → «Dom 8 nov» (solo la primera letra en mayúscula: los meses van en minúscula)
const fechaCorta = (f: string) => dia(f).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "").replace(",", "").replace(/^./, (l) => l.toUpperCase());
const enDias = (n: number) => (n <= 0 ? "hoy" : n === 1 ? "mañana" : `en ${n} días`);
const pctDe = (m: ModuloTarjeta) => (m.clasesPlan ? Math.round((m.hechas / m.clasesPlan) * 100) : 0);
const enlaceClase = (m: ModuloTarjeta, num: string | null) => `/classroom/${m.slug}${num ? `/${num}` : ""}`;

function Tarjeta({ m, club, hoy, indice, edicion }: { m: ModuloTarjeta; club: boolean; hoy: string; indice: number; edicion?: Edicion | null }) {
  const { abrir } = useSubirPlan();
  const sistemas = m.slug === "maestria-systems";
  // «Próximamente»: sin clases todavía, o puesto a mano en el engranaje (el equipo sí puede entrar, para prepararlo)
  const proximamente = m.clasesTotal === 0 || (m.proximamente && !edicion);
  // El bonus B01 (las grabaciones de los directos) es un módulo más (Cristian, 2 nov); como los directos, solo del completo
  const candadoPlan = club && (sistemas || m.esBonus);
  const pct = pctDe(m);
  const nuevo = m.abre && diasEntre(m.abre, hoy) >= 0 && diasEntre(m.abre, hoy) < 7 && m.orden > 6;
  const href = candadoPlan ? undefined : enlaceClase(m, m.siguienteClase?.num ?? m.primeraClase);
  const meta = m.esBonus ? ["Bonus", !proximamente && `${m.clasesTotal} ${m.clasesTotal === 1 ? "grabación" : "grabaciones"}`].filter(Boolean).join(" · ")
    : m.clasesTotal === 0 ? "Nuevo módulo" : `${m.clasesTotal} clases`;   // sin el código del módulo (Cristian, 3 nov)
  const oculto = edicion?.modulos[m.id]?.oculto;
  const estado = oculto ? <span className="estado"><i />Oculto</span>
    : proximamente ? null
    : m.proximamente ? <span className="estado"><i />Próximamente</span>
    : candadoPlan ? null
    : pct === 100 ? <span className="estado hecho"><i />Completado</span>
    : m.hechas > 0 ? <span className="estado curso"><i />En curso</span>
    : nuevo ? <span className="estado curso"><i />Nuevo</span>
    : <span className="estado"><i />Sin empezar</span>;
  const accion = candadoPlan ? "Ver qué incluye" : sistemas ? "Ver los 9 sistemas" : m.esBonus && m.hechas === 0 ? "Ver grabaciones" : pct === 100 ? "Repasar" : m.hechas > 0 ? "Continuar" : "Empezar";

  const contenido = (
    <>
      <div className={`img${candadoPlan ? " con-candado" : ""}`}>
        {m.portada ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={m.portada} {...versiones(m.portada)} alt="" loading={indice < 6 ? "eager" : "lazy"} width={640} height={360} />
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
          <p className="incl">{m.esBonus ? "Las grabaciones de los directos aparecen aquí después de cada sesión." : "Las clases están en camino: te avisamos cuando salgan."}</p>
        ) : (
          <>
            {club && !candadoPlan && m.clasesPlan < m.clasesTotal && <p className="incl">{m.clasesPlan} de {m.clasesTotal} episodios incluidos</p>}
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
          <img src={pequena(m.portada)} alt="" loading="lazy" width={224} height={126} />
        ) : (
          <div className="portada-texto" />
        )}
        <Icon nombre="candado" />
      </div>
      <div>
        <div className="meta">{m.clasesTotal} clases</div>
        <h3>{m.titulo}</h3>
        {m.borrador && <Etiqueta className="borrador">Borrador</Etiqueta>}
      </div>
      <div className="cuando">
        {m.bloqueadoPor
          ? <span title={`Aprueba el examen de «${m.bloqueadoPor}» para abrirlo`}><b>Aprueba el examen</b>del módulo anterior</span>
          : m.abre ? <><b>{fechaCorta(m.abre)}</b>{enDias(dias ?? 0)}</> : <b>Próximamente</b>}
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

const FILAS_AL_ENTRAR = 5;

// Portadas a 640 px (auditoría 3 nov: las 6 primeras pesaban 1,2 MB): las de public/portadas en public/portadas/640 y
// las subidas desde el panel (bucket «portadas», modulos/…) en modulos/640/… (Cristian, 4 nov). La tarjeta mide unos
// 380 px: con pantalla normal baja la de 640 y con retina, la de 1280.
const LOCAL = /^\/portadas\/([\w-]+\.webp)$/;
const SUBIDA = /^(https:\/\/[^/]+\/storage\/v1\/object\/public\/portadas\/modulos)\/([\w-]+\.webp)$/;
const pequena = (url: string) => url.replace(LOCAL, "/portadas/640/$1").replace(SUBIDA, "$1/640/$2");
const versiones = (url: string) => LOCAL.test(url) || SUBIDA.test(url)
  ? { srcSet: `${pequena(url)} 640w, ${url} 1280w`, sizes: "(max-width: 560px) 82vw, (max-width: 900px) 50vw, 380px" }
  : {};

export function Modulos({ modulos, club, hoy, edicion, nivel = null, reglas = {} }: Props) {
  const [todas, setTodas] = useState(false);
  const normales = modulos.filter((m) => !m.esBonus);
  const cerrado = (m: ModuloTarjeta) => !m.abierto && m.clasesTotal > 0 && !m.proximamente;
  const abiertos = normales.filter((m) => !cerrado(m));
  const cerrados = normales.filter(cerrado).sort((a, b) => (a.abre ?? "9").localeCompare(b.abre ?? "9") || a.orden - b.orden);
  const bonus = modulos.filter((m) => m.esBonus);
  // «Continuar viendo» del popup: el primer módulo empezado y sin terminar; si no hay, el primero con clases
  const conClases = abiertos.filter((m) => m.siguienteClase && !(club && m.slug === "maestria-systems")).sort((a, b) => a.orden - b.orden);
  const seguir = conClases.find((m) => m.hechas > 0) ?? conClases[0];
  const formas: FormasDeGanar = { reglas, continuar: seguir ? enlaceClase(seguir, seguir.siguienteClase?.num ?? null) : null, club };


  return (
    <>
      {/* Portada y «Tu avance» en una sola tarjeta azul (Cristian, 2 nov; sin «Continúa donde lo dejaste») */}
      <section className="portada-cr">
        <div className="texto">
          <span className="mono">Classroom · {normales.length} módulos</span>
          <h1>
            Tu programa, <em>un módulo cada semana</em>
          </h1>
          <p>Cada semana se abre un módulo nuevo y te avisamos por email cuando llega.</p>
        </div>
        {/* Derecha: la insignia del nivel, sus puntos y «Subir de nivel» (Cristian, 2 nov: más de juego) */}
        <div className="avance-cr">
          {nivel ? (
            <div className="nivel-cr">
              <Insignia clave={nivel.clave} tam={84} titulo={`Nivel ${nivel.nombre}`} />
              <div>
                <span className="mono">Tu nivel</span>
                <b>Nivel {nivel.nombre}</b>
                <small>{nivel.puntos} puntos{nivel.siguiente ? ` · te faltan ${nivel.faltan} para ${nivel.siguiente}` : " · nivel máximo"}</small>
                <BarraProgreso valor={nivel.siguientePuntos ? Math.min(100, Math.round((nivel.puntos / nivel.siguientePuntos) * 100)) : 100} etiqueta="Progreso hacia el siguiente nivel" />
              </div>
            </div>
          ) : (
            <span className="mono">Equipo · sin nivel</span>
          )}
          <SubirNivel nivel={nivel} formas={formas} />
        </div>
      </section>

      {abiertos.length + bonus.length > 0 && (
        <>
          <div className="grupo-tit"><h2>Abiertos</h2><p>{abiertos.length} {abiertos.length === 1 ? "módulo" : "módulos"}</p></div>
          <section className="rejilla">
            {abiertos.map((m, i) => (
              <Tarjeta key={m.slug} m={m} club={club} hoy={hoy} indice={i} edicion={edicion} />
            ))}
            {/* El bonus, el último, con su engranaje (sin mover ni borrar: EditorModulo lo deja aparte) */}
            {bonus.map((m, i) => (
              <Tarjeta key={m.slug} m={m} club={club} hoy={hoy} indice={abiertos.length + i} edicion={edicion} />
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

    </>
  );
}
