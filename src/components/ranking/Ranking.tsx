// Ranking en formato juego (plan §7.10, maqueta ranking.html): 7 días / 30 días / siempre, los 5 niveles con cuántos
// alumnos hay en cada uno, la tabla (top 100 y «Tú» resaltado), tu barra hacia el siguiente nivel y cómo se ganan los
// puntos. Sin JavaScript en el navegador: el periodo va en la URL. Las insignias de cada nivel llegan en la Fase 8.
import Link from "next/link";
import { comoSeGanan, cifra, PERIODOS, textoFalta, type FilaRanking, type MiNivel, type NivelRanking, type Periodo, type ReglasPuntos } from "@/lib/ranking";

type Props = { periodo: Periodo; filas: FilaRanking[]; niveles: NivelRanking[]; yo: MiNivel | null; reglas: ReglasPuntos; completo: boolean; femenino: boolean };

const inicial = (n: string) => n.trim().charAt(0).toUpperCase() || "·";

export function Ranking({ periodo, filas, niveles, yo, reglas, completo, femenino }: Props) {
  const mia = filas.find((f) => f.soy_yo);
  const porcentaje = yo && yo.siguiente_puntos ? Math.min(100, Math.round((yo.puntos / yo.siguiente_puntos) * 100)) : 100;

  return (
    <>
      <div className="titulo-sec primero rk-tit">
        <div>
          <span className="mono">Ranking</span>
          <h2>Sube de nivel como en un juego</h2>
        </div>
        <nav className="seg" aria-label="Periodo">
          {PERIODOS.map((p) => (
            <Link key={p.clave} href={`/ranking?periodo=${p.clave}`} aria-current={p.clave === periodo ? "page" : undefined} className={p.clave === periodo ? "activo" : undefined}>
              {p.texto}
            </Link>
          ))}
        </nav>
      </div>

      <section className="rk-niveles" aria-label="Niveles">
        {niveles.map((n) => (
          <div key={n.nivel} className={`rk-nivel glass${yo?.nivel === n.nivel ? " tu" : ""}`}>
            <b>{femenino ? n.f : n.m}</b>
            <span>{n.alumnos} {n.alumnos === 1 ? "alumno" : "alumnos"} · {cifra(n.puntos)}</span>
          </div>
        ))}
      </section>

      <div className="rk-dos">
        {filas.some((f) => f.puntos > 0) ? (
          <div className="rk-tabla glass">
            <table>
              <thead>
                <tr><th>#</th><th>Alumno</th><th className="oc">Nivel</th><th className="pts">Puntos</th></tr>
              </thead>
              <tbody>
                {filas.map((f, i) => (
                  <tr key={i} className={f.soy_yo ? "yo" : undefined}>
                    <td className="pos">{f.puesto}</td>
                    <td>
                      <span className="rk-alumno">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {f.foto_url ? <img src={f.foto_url} alt="" width={28} height={28} /> : <span className="rk-mini" aria-hidden="true">{inicial(f.nombre)}</span>}
                        {f.soy_yo ? "Tú" : f.nombre}
                      </span>
                    </td>
                    <td className="oc">{f.nivel_nombre ?? "—"}</td>
                    <td className="pts">{cifra(f.puntos)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!!mia && mia.puesto > 100 && <p className="rk-nota">Tu puesto está fuera del top 100.</p>}
          </div>
        ) : (
          <p className="rk-vacio glass">Todavía nadie ha sumado puntos en este periodo. Completa una clase y estrena el ranking.</p>
        )}

        <div className="rk-lado">
          {yo && (
            <article className="glass rk-tarjeta">
              <span className="mono">Tú</span>
              <h3>
                {yo.nombre ? `${yo.nombre} · ` : ""}{cifra(yo.puntos)} puntos{mia && mia.puntos > 0 ? ` · puesto ${mia.puesto}` : ""}
              </h3>
              <div className="barra" role="progressbar" aria-valuenow={porcentaje} aria-valuemin={0} aria-valuemax={100} aria-label="Hacia el siguiente nivel">
                <div style={{ width: `${porcentaje}%` }} />
              </div>
              <p className="rk-falta">{textoFalta(yo)}</p>
            </article>
          )}
          <article className="glass rk-tarjeta">
            <span className="mono">Cómo se ganan los puntos</span>
            <div className="rk-como">
              {comoSeGanan(reglas, completo).map((r) => (
                <div key={r.texto}>{r.texto}<b>+{r.puntos}</b></div>
              ))}
            </div>
            <p className="rk-falta">
              {completo ? "Maestro y Gran Maestro piden además 5 y 10 entregables aprobados." : "Maestro y Gran Maestro piden además 60 y 120 días desde tu alta."}
            </p>
          </article>
        </div>
      </div>
    </>
  );
}
