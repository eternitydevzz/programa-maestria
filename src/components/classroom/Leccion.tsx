"use client";
// Vista de una clase: reproductor, «Marcar completada» guardado en la base de datos, activo y lista del módulo.
// En el Club, los episodios «solo programa completo» salen con 🔒 y no se abren (su contenido no sale de la base de datos).
// El vídeo de Bunny con token firmado llega en esta misma fase cuando haya un vídeo de prueba (plan, Fase 1).
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { Icon } from "@/components/Icon";
import { marcarClase } from "@/lib/acciones/progreso";
import type { ClaseLista, ModuloTarjeta } from "@/lib/datos/programa";

type Props = {
  modulo: ModuloTarjeta;
  clases: ClaseLista[];
  actual: ClaseLista;
  activo: string | null;
  resumen: string | null;
  club: boolean;
};

function Reproductor({ clase, portada }: { clase: ClaseLista; portada: string | null }) {
  return (
    <div className="reproductor">
      {portada && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={portada} alt="" />
      )}
      <span className="play">
        <Icon nombre={clase.tipo === "recurso" ? "descarga" : "play"} />
      </span>
      <div className="aviso">
        <span className="mono">{clase.tipo === "recurso" ? "Recurso descargable" : "Clase grabada"}</span>
        <span>{clase.tipo === "recurso" ? "Archivo pendiente de subir" : "Vídeo pendiente de subir"}</span>
      </div>
    </div>
  );
}

export function Leccion({ modulo, clases, actual, activo, resumen, club }: Props) {
  const [hecha, setHecha] = useState(actual.hecha);
  const [hechaVista, ponerHecha] = useOptimistic(hecha);
  const [guardando, empezar] = useTransition();
  const [error, setError] = useState("");
  const delPlan = clases.filter((c) => !(club && c.soloCompleto));
  const indice = delPlan.findIndex((c) => c.id === actual.id);
  const siguiente = delPlan.slice(indice + 1).find((c) => !c.candado);
  const hechas = delPlan.filter((c) => (c.id === actual.id ? hechaVista : c.hecha)).length;
  const pct = delPlan.length ? Math.round((hechas / delPlan.length) * 100) : 0;

  const alternar = () =>
    empezar(async () => {
      const nuevo = !hecha;
      ponerHecha(nuevo);
      setError("");
      const r = await marcarClase(actual.id, nuevo);
      if (r.ok) setHecha(r.datos.hecha);
      else setError(r.error.mensaje);
    });

  const grupos = [...new Set(clases.map((c) => c.grupo))];

  return (
    <div className="clase-grid">
      <div>
        <Reproductor clase={actual} portada={modulo.portada} />

        <section className="clase-info glass">
          <div className="clase-info-cab">
            <div>
              <span className="tipo">
                Clase {indice + 1} de {delPlan.length} · {actual.tipo === "recurso" ? "Recurso" : "Grabada"}
              </span>
              <h3>{actual.titulo}</h3>
            </div>
            <div className="clase-botones">
              <button type="button" className={`btn-sec${hechaVista ? " hecha" : ""}`} onClick={alternar} disabled={guardando} aria-pressed={hechaVista}>
                <Icon nombre="check" /> {hechaVista ? "Completada" : "Marcar como completada"}
              </button>
              {siguiente && (
                <Link href={`/classroom/${modulo.slug}/${siguiente.num}`} className="btn">
                  Siguiente clase <Icon nombre="derecha" />
                </Link>
              )}
            </div>
          </div>
          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}
          {resumen && <p className="clase-resumen">{resumen}</p>}
          {activo && (
            <div className="activo">
              <i>
                <Icon nombre="estrella" />
              </i>
              <div>
                <span className="mono">Activo que te llevas</span>
                <strong>{activo}</strong>
              </div>
            </div>
          )}
        </section>
      </div>

      <aside className="lista-clases glass" aria-label="Clases del módulo">
        <div className="lista-cab">
          <strong>Contenido del módulo</strong>
          <span>
            {hechas} de {delPlan.length} · {pct}%
          </span>
        </div>
        <div className="barra">
          <div style={{ width: `${pct}%` }} />
        </div>
        {grupos.map((g) => (
          <div key={g}>
            <div className="lista-grupo">{g}</div>
            {clases
              .filter((c) => c.grupo === g)
              .map((c) => {
                const ok = c.id === actual.id ? hechaVista : c.hecha;
                const esActual = c.id === actual.id;
                const contenido = (
                  <>
                    <i className={`circulo${ok ? " ok" : ""}`}>{ok ? <Icon nombre="check" /> : c.num}</i>
                    <span>
                      {c.titulo}
                      <small>{c.candado?.motivo === "plan" ? "Incluido en el programa completo" : c.tipo === "recurso" ? "Recurso" : "Grabada"}</small>
                    </span>
                    {c.candado && (
                      <span className="cand" aria-label={c.candado.motivo === "plan" ? "Incluido en el programa completo" : "Todavía cerrada"}>
                        <Icon nombre="candado" />
                      </span>
                    )}
                  </>
                );
                return c.candado ? (
                  <span key={c.id} className="lista-item bloq" title={c.candado.motivo === "plan" ? "Incluido en el programa completo" : undefined}>
                    {contenido}
                  </span>
                ) : (
                  <Link key={c.id} href={`/classroom/${modulo.slug}/${c.num}`} className={`lista-item${esActual ? " actual" : ""}`} aria-current={esActual ? "page" : undefined}>
                    {contenido}
                  </Link>
                );
              })}
          </div>
        ))}
      </aside>
    </div>
  );
}
