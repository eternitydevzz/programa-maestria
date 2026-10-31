// «04 · Esta semana» de Inicio (§7.3, maqueta inicio.html): en el completo, el próximo directo con cuenta atrás, el mini
// ranking (top 5 + su puesto) y su último entregable; en el Club, la tarjeta de lo que le falta y el mini ranking.
import Link from "next/link";
import { Insignia } from "@/components/niveles/Insignia";
import { CandadoPlan } from "@/components/planes/PopupSubirPlan";
import type { Perfil } from "@/lib/dal";
import { ESTADO_ENTREGABLE, miniRanking } from "@/lib/contenido/inicio";
import { leerProximoDirecto } from "@/lib/datos/directos";
import { leerUltimoEntregable } from "@/lib/datos/entregables";
import { leerRanking } from "@/lib/datos/ranking";
import type { ClaveNivel } from "@/lib/niveles/insignias";
import { cifra } from "@/lib/ranking";
import { ProximoDirecto } from "./ProximoDirecto";

export async function EstaSemana({ yo, club, numero }: { yo: Perfil; club: boolean; numero: string }) {
  const [{ filas }, directo, entregable] = await Promise.all([
    leerRanking("30d"),
    club ? null : leerProximoDirecto(),
    club ? null : leerUltimoEntregable(yo.id),
  ]);
  const ranking = miniRanking(filas);
  return (
    <section className="sec">
      <div className="tit"><div><span className="mono">{numero} · Esta semana</span><h2>Lo que pasa en Código Maestria</h2></div></div>
      <div className="semana">
        {club ? (
          <CandadoPlan que="Todo esto" className="t t-oscura">
            <span className="mono">Programa completo</span>
            <h3>Lo que te falta en el programa completo →</h3>
            <p>Directos L · X · V, entregables revisados, Sistemas, Simulador de ventas y 10 usos de Maestro al día.</p>
          </CandadoPlan>
        ) : (
          <ProximoDirecto directo={directo} />
        )}

        <Link className="t glass ranking tarjeta" href="/ranking">
          <span className="mono">Ranking · 30 días</span>
          {ranking.length ? (
            <ol>
              {ranking.map((f) => (
                <li key={f.puesto} className={f.soy_yo ? "yo" : undefined}>
                  <b>{f.puesto}</b>
                  {f.nivel && <Insignia clave={f.nivel as ClaveNivel} tam={26} />}
                  {f.soy_yo ? "Tú" : f.nombre}
                  <small>{cifra(f.puntos)}</small>
                </li>
              ))}
            </ol>
          ) : (
            <p>Todavía nadie ha sumado puntos este mes. Completa una clase y estrena el ranking.</p>
          )}
        </Link>

        {!club && (
          entregable ? (
            <Link className="t glass tarjeta" href={entregable.clase ? `/classroom/${entregable.clase.slug}/${entregable.clase.num}` : "/classroom"}>
              <span className="mono">Tu último entregable</span>
              <h3>{entregable.clase ? `${entregable.clase.titulo} (${entregable.clase.codigo} · Clase ${entregable.clase.num})` : "Entregable"}</h3>
              <div className="estado">
                <span className={`tipo ${ESTADO_ENTREGABLE[entregable.estado].color}`}>{ESTADO_ENTREGABLE[entregable.estado].texto}</span>
                <span className="fecha-ent">Enviado el {new Date(entregable.creado_en).toLocaleDateString("es-ES", { day: "numeric", month: "long" })}</span>
              </div>
            </Link>
          ) : (
            <Link className="t glass tarjeta" href="/classroom">
              <span className="mono">Tu último entregable</span>
              <h3>Todavía no has enviado ningún entregable</h3>
              <p>Las clases con entregable tienen su formulario al final. El equipo lo revisa y te da feedback.</p>
            </Link>
          )
        )}
      </div>
    </section>
  );
}
