// Ranking «atrevido» (maqueta ranking-b.html, elegida por Cristian el 2 nov): portada azul como el Classroom con el
// podio de los 3 primeros (huecos «Libre» si hay menos), «Tu camino» con los 6 niveles y «Estás aquí», y la tabla con
// «Cómo se ganan los puntos» en fichas. El periodo va en la URL; el único JavaScript es el popup «Subir de nivel».
import Link from "next/link";
import { SubirNivel } from "@/components/classroom/SubirNivel";
import { CreditosInsignias } from "@/components/niveles/CreditosInsignias";
import { Insignia } from "@/components/niveles/Insignia";
import { nombreCurioso, type ClaveInsignia, type ClaveNivel } from "@/lib/niveles/insignias";
import { resumenNivel } from "@/lib/niveles/resumen";
import { comoSeGanan, cifra, PERIODOS, textoFalta, type FilaRanking, type MiNivel, type NivelRanking, type Periodo, type ReglasPuntos } from "@/lib/ranking";

type Props = { periodo: Periodo; filas: FilaRanking[]; niveles: NivelRanking[]; yo: MiNivel | null; reglas: ReglasPuntos; completo: boolean; femenino: boolean };

const inicial = (n: string) => n.trim().charAt(0).toUpperCase() || "·";

// Las fichas de puntos: las de comoSeGanan más el test de módulo y comentar (también dan puntos; Cristian, 2 nov)
function fichas(r: ReglasPuntos, completo: boolean) {
  const base = comoSeGanan(r, completo);
  const test = r.test ? { texto: "Test de módulo aprobado", puntos: r.test } : null;
  // Publicar, también (Cristian, 4 nov)
  const publicar = r.publicacion ? { texto: "Publicar en la comunidad (hasta 3 al día)", puntos: r.publicacion } : null;
  const comentar = r.comentario ? { texto: "Comentar en la comunidad (hasta 5 al día)", puntos: r.comentario } : null;
  return [base[0], test, ...base.slice(1), publicar, comentar].filter((x): x is { texto: string; puntos: number } => !!x);
}

function Cara({ f }: { f: FilaRanking }) {
  // eslint-disable-next-line @next/next/no-img-element
  return f.foto_url ? <img className="cara" src={f.foto_url} alt="" width={64} height={64} /> : <span className="cara" aria-hidden="true">{inicial(f.nombre)}</span>;
}

export function Ranking({ periodo, filas, niveles, yo, reglas, completo, femenino }: Props) {
  const conPuntos = filas.filter((f) => f.puntos > 0);
  const mia = conPuntos.find((f) => f.soy_yo);
  const nivel = resumenNivel(yo, femenino);
  const libres = Math.max(0, 3 - conPuntos.length);
  // Podio en el orden 2 · 1 · 3
  const podio = [conPuntos[1], conPuntos[0], conPuntos[2]];
  const camino = [{ nivel: "curioso" as ClaveInsignia, nombre: nombreCurioso(femenino), puntos: 0 }, ...niveles.map((n) => ({ nivel: n.nivel as ClaveInsignia, nombre: femenino ? n.f : n.m, puntos: n.puntos }))];
  const aqui = (yo?.nivel as ClaveNivel | null) ?? "curioso";

  return (
    <>
      <section className="portada-rk">
        <div className="texto">
          <span className="mono">Ranking · {PERIODOS.find((p) => p.clave === periodo)?.texto.toLowerCase()}</span>
          <h1>¿Quién sube <em>más rápido</em>?</h1>
          <p>
            {mia ? `Vas el ${mia.puesto}.º con ${cifra(mia.puntos)} puntos.` : "Todavía no tienes puntos en este periodo: completa una clase y entra en la tabla."}
            {libres > 0 && ` ${libres === 1 ? "Queda un hueco" : `Quedan ${libres} huecos`} en el podio para el siguiente que sume puntos.`}
          </p>
          <nav className="seg" aria-label="Periodo">
            {PERIODOS.map((p) => (
              <Link key={p.clave} href={`/ranking?periodo=${p.clave}`} aria-current={p.clave === periodo ? "page" : undefined} className={p.clave === periodo ? "si" : undefined}>{p.texto}</Link>
            ))}
          </nav>
          {nivel && <SubirNivel nivel={nivel} formas={{ reglas, continuar: "/classroom", club: !completo }} className="subir-rk" />}
          {/* Mejora 16: canjear también desde el ranking (Cristian, 30 nov) */}
          <Link href="/canjear" className="btn-sec canjear-rk">Canjear mis puntos</Link>
        </div>
        <div className="podio" aria-label="Podio">
          {podio.map((f, i) => {
            const puesto = [2, 1, 3][i];
            return f ? (
              <div key={puesto} className={`peldano p${puesto}${f.soy_yo ? " yo" : ""}`}>
                <Cara f={f} /><b>{f.soy_yo ? "Tú" : f.nombre}</b><small>{cifra(f.puntos)} puntos</small><div className="base">{puesto}</div>
              </div>
            ) : (
              <div key={puesto} className={`peldano p${puesto} libre`}>
                <span className="cara" aria-hidden="true">?</span><b>Libre</b><small>—</small><div className="base">{puesto}</div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grupo-rk"><h2>Tu camino</h2><p>{nombreCurioso(femenino)} → {camino[camino.length - 1].nombre} · un certificado en cada nivel desde {camino[1]?.nombre}</p></div>
      <section className="mapa-rk" aria-label="Niveles">
        {camino.map((n, i) => {
          const tuyo = n.nivel === aqui;
          const hecho = camino.findIndex((c) => c.nivel === aqui) >= i;
          return (
            <div key={n.nivel} className={`parada${tuyo ? " tu" : ""}`}>
              {tuyo && <span className="aqui"><i />Estás aquí</span>}
              <Insignia clave={n.nivel} tam={tuyo ? 64 : 52} apagada={!hecho} titulo={n.nombre} />
              <b>{n.nombre}</b>
              <span>{cifra(n.puntos)} pts{i > 0 ? " · certificado" : ""}</span>
            </div>
          );
        })}
      </section>

      <div className="grupo-rk"><h2>Tabla completa</h2>{yo && <p>{textoFalta(yo)}</p>}</div>
      <div className="dos-col">
        {conPuntos.length ? (
          <div className="envoltura-tabla glass">
            <table className="tabla">
              <thead>
                <tr><th>#</th><th>Alumno</th><th className="oc">Nivel</th><th className="pts">Puntos</th></tr>
              </thead>
              <tbody>
                {filas.map((f, i) => (
                  <tr key={i} className={f.soy_yo ? "yo" : undefined}>
                    <td className="pos">{f.puesto}</td>
                    <td>
                      <span className="nombre-av">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {f.foto_url ? <img className="mini" src={f.foto_url} alt="" width={28} height={28} /> : <span className="mini" aria-hidden="true">{inicial(f.nombre)}</span>}
                        <span>{f.soy_yo ? "Tú" : f.nombre}</span>
                        {!!f.estrellas && <span className="estrellas-rk" title={`${f.estrellas} ${f.estrellas === 1 ? "estrella" : "estrellas"}`}>⭐ {f.estrellas}</span>}
                      </span>
                    </td>
                    {/* Sin nivel = «Curioso», el nivel de entrada (2 nov); de los demás no sabemos si es Curioso o Curiosa */}
                    <td className="oc"><Insignia clave={(f.nivel ?? "curioso") as ClaveInsignia} tam={26} /> {f.nivel_nombre ?? "Curioso/a"}</td>
                    <td className="pts">{cifra(f.puntos)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!!mia && mia.puesto > 100 && <p className="vacio-nota">Tu puesto está fuera del top 100.</p>}
          </div>
        ) : (
          <article className="t glass">
            <span className="mono">Todavía sin puntos</span>
            <p>Nadie ha sumado puntos en este periodo. Completa una clase y estrena el ranking.</p>
          </article>
        )}

        <article className="t glass">
          <span className="mono">Cómo se ganan los puntos</span>
          <div className="fichas">
            {fichas(reglas, completo).map((r) => (
              <div key={r.texto}><b>+{r.puntos}</b><span>{r.texto}</span></div>
            ))}
          </div>
          <p className="req">
            {completo ? "Maestro y Gran Maestro piden además 5 y 10 entregables aprobados." : "Maestro y Gran Maestro piden además 60 y 120 días desde tu alta."}
          </p>
        </article>
      </div>
      <CreditosInsignias />
    </>
  );
}
