"use client";
// Panel → Entregables (plan §8.5): mismo HTML y clases que maquetas/panel-gestion.html?tab=entregables (chips, dos-col,
// envoltura-tabla glass + tabla, ficha en t glass, criterios, campo): bandeja por estado → abrir → pre-revisión
// de la IA (solo propone) → feedback → Aprobar o Pedir cambios. Los puntos, la notificación y el email los pone la base de datos.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Chip, Chips } from "@/components/ui/Chips";
import { revisarEntregable } from "@/lib/acciones/entregables";
import type { EntregableRevisor, FilaBandeja } from "@/lib/datos/entregables";
import { ETIQUETA_VALORACION, rubricaDe, type EstadoEntregable, type Prerevision } from "@/lib/entregables/reglas";

const ESTADOS: { clave: EstadoEntregable; texto: string; tipo: string }[] = [
  { clave: "enviado", texto: "Pendientes", tipo: "naranja" },
  { clave: "a_corregir", texto: "A corregir", tipo: "gris" },
  { clave: "aprobado", texto: "Aprobados", tipo: "verde" },
];
const ETIQUETA_ESTADO: Record<EstadoEntregable, { texto: string; tipo: string }> = {
  enviado: { texto: "Pendiente", tipo: "naranja" },
  a_corregir: { texto: "A corregir", tipo: "gris" },
  aprobado: { texto: "Aprobado", tipo: "verde" },
};

const hace = (iso: string) => {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (min < 1) return "hace un momento";
  if (min < 60) return `hace ${min} min`;
  const horas = Math.round(min / 60);
  if (horas < 24) return `hace ${horas} h`;
  const dias = Math.round(horas / 24);
  return dias === 1 ? "ayer" : `hace ${dias} días`;
};
// Color de la etiqueta de cada criterio de la pre-revisión
const TIPO_VALORACION: Record<Prerevision["criterios"][number]["valoracion"], string> = {
  cumple: "verde", a_medias: "naranja", no_cumple: "rojo", sin_evaluar: "gris",
};
const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" });

function Ficha({ e, puntosAprobar }: { e: EntregableRevisor; puntosAprobar: number }) {
  const router = useRouter();
  const [feedback, setFeedback] = useState(e.feedback ?? "");
  const [aviso, setAviso] = useState("");
  const [guardando, empezar] = useTransition();
  const pendiente = e.estado === "enviado";

  const decidir = (decision: "aprobado" | "a_corregir") =>
    empezar(async () => {
      setAviso("");
      const r = await revisarEntregable(e.id, decision, feedback);
      if (!r.ok) return setAviso(r.error.mensaje);
      setAviso(decision === "aprobado" ? "Aprobado. Al alumno le llega el aviso." : "Cambios pedidos. Al alumno le llega el aviso con tu feedback.");
      router.refresh();
    });

  return (
    <section className="t glass pent-ficha" aria-labelledby="pent-titulo">
      <span className="mono">{e.alumno} · {e.clase.split(" · ").slice(0, 2).join(" · ")}</span>
      <h3 id="pent-titulo">{e.clase.split(" · ").slice(2).join(" · ")}</h3>
      <p className="pent-meta" suppressHydrationWarning>
        <span className={`tipo ${ETIQUETA_ESTADO[e.estado].tipo}`}>{ETIQUETA_ESTADO[e.estado].texto}</span> Enviado {hace(e.creado_en)}
      </p>

      {e.tuTarea && (
        <div className="pent-bloque">
          <span className="mono">Tu tarea (lo que se pidió)</span>
          <p>{e.tuTarea}</p>
        </div>
      )}
      <div className="pent-bloque">
        <span className="mono">Entrega</span>
        {e.texto && <p className="pent-texto">{e.texto}</p>}
        {e.enlace && (
          <p>
            <a href={e.enlace} target="_blank" rel="noopener noreferrer nofollow">{e.enlace}</a>
          </p>
        )}
      </div>

      <div className="pent-bloque">
        <span className="mono">Pre-revisión de la IA (solo propone)</span>
        {e.prerevision ? (
          <>
            <div className="criterios">
              {e.prerevision.resultado.criterios.map((c, i) => (
                <div key={i}>
                  <div className="criterio-txt">
                    <span>{c.criterio}</span>
                    {c.nota && <small>{c.nota}</small>}
                  </div>
                  <span className={`tipo ${TIPO_VALORACION[c.valoracion]}`}>{ETIQUETA_VALORACION[c.valoracion]}</span>
                </div>
              ))}
            </div>
            {e.prerevision.resultado.resumen && <p className="pent-nota">{e.prerevision.resultado.resumen}</p>}
          </>
        ) : (
          <>
            <p className="pent-nota">Todavía no hay pre-revisión (se hace sola unos segundos después de enviar). Rúbrica de la clase:</p>
            <ul className="pent-rubrica">{rubricaDe(e.rubrica).map((r, i) => <li key={i}>{r}</li>)}</ul>
          </>
        )}
      </div>

      {!!e.anteriores.length && (
        <div className="pent-bloque">
          <span className="mono">Otros envíos de esta clase</span>
          <div className="pent-otros">
            {e.anteriores.map((a, i) => (
              <div key={i} className="pent-otro">
                <span className={`tipo ${ETIQUETA_ESTADO[a.estado].tipo}`}>{ETIQUETA_ESTADO[a.estado].texto}</span>
                <small suppressHydrationWarning>{fecha(a.creado_en)}</small>
                {a.feedback && <p>{a.feedback}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {pendiente ? (
        <>
          <label className="campo">
            Tu feedback
            <textarea rows={4} maxLength={5000} value={feedback} onChange={(ev) => setFeedback(ev.target.value)}
              placeholder="Qué está bien y qué tiene que mejorar (obligatorio para pedir cambios)" />
          </label>
          <div className="fila-botones">
            <button type="button" className="btn" disabled={guardando} onClick={() => decidir("aprobado")}>
              Aprobar{puntosAprobar > 0 ? ` · +${puntosAprobar} puntos` : ""}
            </button>
            <button type="button" className="btn-sec" disabled={guardando} onClick={() => decidir("a_corregir")}>Pedir cambios</button>
          </div>
        </>
      ) : (
        e.feedback && (
          <div className="pent-bloque">
            <span className="mono">Feedback enviado</span>
            <p className="pent-texto">{e.feedback}</p>
          </div>
        )
      )}
      {aviso && <p className="panel-aviso" role="status">{aviso}</p>}
    </section>
  );
}

type Props = {
  estado: EstadoEntregable;
  filas: FilaBandeja[];
  cuenta: Record<EstadoEntregable, number>;
  abierto: EntregableRevisor | null;
  puntosAprobar: number;
};

export function Bandeja({ estado, filas, cuenta, abierto, puntosAprobar }: Props) {
  const router = useRouter();
  return (
    <div className="pent">
      <Chips etiqueta="Estado de los entregables">
        {ESTADOS.map((x) => (
          <Chip key={x.clave} activo={estado === x.clave} contador={cuenta[x.clave]} onClick={() => router.push(`/admin/entregables?estado=${x.clave}`)}>
            {x.texto}
          </Chip>
        ))}
      </Chips>
      <div className="dos-col">
        {filas.length ? (
          <div className="envoltura-tabla glass">
            <table className="tabla">
              <thead>
                <tr><th>Alumno</th><th>Clase</th><th className="oc">Enviado</th><th>Estado</th></tr>
              </thead>
              <tbody>
                {filas.map((f) => (
                  <tr key={f.id} className={abierto?.id === f.id ? "abierta" : undefined}>
                    <td><Link href={`/admin/entregables?estado=${estado}&id=${f.id}`}>{f.alumno}</Link></td>
                    <td>{f.clase.split(" · ").slice(0, 2).join(" · ")}</td>
                    <td className="oc" suppressHydrationWarning>{hace(f.creado_en)}</td>
                    <td><span className={`tipo ${ETIQUETA_ESTADO[f.estado].tipo}`}>{ETIQUETA_ESTADO[f.estado].texto}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="panel-vacio">
            {estado === "enviado" ? "No hay entregables pendientes. Te llega un email cuando un alumno envíe uno." : "No hay entregables en este estado."}
          </p>
        )}
        {abierto ? <Ficha key={abierto.id + abierto.estado} e={abierto} puntosAprobar={puntosAprobar} /> : filas.length > 0 && <p className="panel-vacio">Abre un entregable para revisarlo.</p>}
      </div>
    </div>
  );
}
