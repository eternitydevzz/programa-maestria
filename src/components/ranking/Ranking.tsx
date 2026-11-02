// Ranking en formato juego (plan §7.10): el mismo HTML y las mismas clases que maquetas/ranking.html (seg, niveles-cnt
// con nv glass, dos-col, envoltura-tabla glass + tabla, nombre-av con mini, t glass con tu-barra y como). Sin JavaScript
// en el navegador: el periodo va en la URL.
import { Insignia } from "@/components/niveles/Insignia";
import { CreditosInsignias } from "@/components/niveles/CreditosInsignias";
import type { ClaveNivel } from "@/lib/niveles/insignias";
import Link from "next/link";
import { BarraProgreso } from "@/components/ui/BarraProgreso";
import { comoSeGanan, cifra, PERIODOS, progresoNivel, textoFalta, type FilaRanking, type MiNivel, type NivelRanking, type Periodo, type ReglasPuntos } from "@/lib/ranking";

type Props = { periodo: Periodo; filas: FilaRanking[]; niveles: NivelRanking[]; yo: MiNivel | null; reglas: ReglasPuntos; completo: boolean; femenino: boolean };

const inicial = (n: string) => n.trim().charAt(0).toUpperCase() || "·";

export function Ranking({ periodo, filas, niveles, yo, reglas, completo, femenino }: Props) {
  const mia = filas.find((f) => f.soy_yo);
  const porcentaje = yo ? progresoNivel(yo, niveles) : 100;

  return (
    <>
      <div className="titulo-sec primero">
        <div>
          <span className="mono">Ranking</span>
          <h2>Sube de nivel como en un juego</h2>
        </div>
        <nav className="seg" aria-label="Periodo">
          {PERIODOS.map((p) => (
            <Link key={p.clave} href={`/ranking?periodo=${p.clave}`} aria-current={p.clave === periodo ? "page" : undefined} className={p.clave === periodo ? "si" : undefined}>
              {p.texto}
            </Link>
          ))}
        </nav>
      </div>

      <section className="niveles-cnt" aria-label="Niveles">
        {niveles.map((n) => (
          <div key={n.nivel} className={`nv glass${yo?.nivel === n.nivel ? " tu" : ""}`}>
            <Insignia clave={n.nivel as ClaveNivel} tam={52} />
            <b>{femenino ? n.f : n.m}</b>
            <span>{n.alumnos} {n.alumnos === 1 ? "alumno" : "alumnos"} · {cifra(n.puntos)}</span>
          </div>
        ))}
      </section>

      <div className="dos-col">
        {filas.some((f) => f.puntos > 0) ? (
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
                      </span>
                    </td>
                    {/* Sin nivel = «Curioso», el nivel de entrada (2 nov); de los demás no sabemos si es Curioso o Curiosa */}
                    <td className="oc"><Insignia clave={(f.nivel ?? "curioso") as ClaveNivel | "curioso"} tam={26} /> {f.nivel_nombre ?? "Curioso/a"}</td>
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

        <div className="columna">
          {yo && (
            <article className="t glass">
              <span className="mono">Tú</span>
              <h3>
                {yo.nombre ? `${yo.nombre} · ` : ""}{cifra(yo.puntos)} puntos{mia && mia.puntos > 0 ? ` · puesto ${mia.puesto}` : ""}
              </h3>
              <div className="tu-barra">
                <BarraProgreso valor={porcentaje} etiqueta="Hacia el siguiente nivel" />
                <span>{textoFalta(yo)}</span>
              </div>
            </article>
          )}
          <article className="t glass">
            <span className="mono">Cómo se ganan los puntos</span>
            <div className="como">
              {comoSeGanan(reglas, completo).map((r) => (
                <div key={r.texto}>{r.texto}<b>+{r.puntos}</b></div>
              ))}
            </div>
            <p className="req">
              {completo ? "Maestro y Gran Maestro piden además 5 y 10 entregables aprobados." : "Maestro y Gran Maestro piden además 60 y 120 días desde tu alta."}
            </p>
          </article>
        </div>
      </div>
      <CreditosInsignias />
    </>
  );
}
