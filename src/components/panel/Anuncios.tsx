"use client";
// Panel → Anuncios (plan §8.6, maqueta panel-gestion.html?tab=anuncios): dos-col con el formulario «Nuevo anuncio» y la
// «Vista previa en Inicio»; debajo, los anuncios con su estado y Apagar / Encender.
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { apagarAnuncio, guardarAnuncio } from "@/lib/acciones/anuncios";
import { TarjetaAnuncio } from "@/components/anuncios/TarjetaAnuncio";

type Anuncio = { id: string; titulo: string; texto: string; enlace: string | null; desde: string; hasta: string | null; activo: boolean };
const dia = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", timeZone: "America/New_York" }) : "sin fin");

function estado(a: Anuncio): [string, string] {
  const ahora = Date.now();
  if (!a.activo) return ["Apagado", "gris"];
  if (new Date(a.desde).getTime() > ahora) return ["Programado", "naranja"];
  if (a.hasta && new Date(a.hasta).getTime() <= ahora) return ["Terminado", "gris"];
  return ["En Inicio", "verde"];
}

export function Anuncios({ lista }: { lista: Anuncio[] }) {
  const router = useRouter();
  const [r, guardar, guardando] = useActionState(guardarAnuncio, null);
  const [vista, setVista] = useState({ titulo: "", texto: "", enlace: "" });
  const [cambiando, empezar] = useTransition();
  const cambiar = (id: string, activo: boolean) => empezar(async () => { await apagarAnuncio(id, activo); router.refresh(); });

  return (
    <>
      <div className="dos-col">
        <form action={guardar} className="t glass">
          <span className="mono">Nuevo anuncio</span>
          <label className="campo">Título<input name="titulo" required minLength={2} maxLength={120} placeholder="Nuevo módulo en camino: Director AI" onChange={(e) => setVista((v) => ({ ...v, titulo: e.target.value }))} /></label>
          <label className="campo">Texto<textarea name="texto" rows={3} required minLength={2} maxLength={600} placeholder="Las primeras clases llegan esta semana." onChange={(e) => setVista((v) => ({ ...v, texto: e.target.value }))} /></label>
          <label className="campo">Enlace <small>(opcional: https://… o /classroom/…)</small><input name="enlace" maxLength={500} placeholder="/classroom" onChange={(e) => setVista((v) => ({ ...v, enlace: e.target.value }))} /></label>
          <div className="dos-campos">
            <label className="campo">Desde <small>(vacío = hoy)</small><input type="date" name="desde" /></label>
            <label className="campo">Hasta <small>(vacío = sin fin)</small><input type="date" name="hasta" /></label>
          </div>
          <button type="submit" className="btn" disabled={guardando}>{guardando ? "Guardando…" : "Programar anuncio"}</button>
          <p className="panel-aviso" role="status">{r && (r.ok ? "Anuncio guardado." : r.error.mensaje)}</p>
        </form>
        <section className="t glass">
          <span className="mono">Vista previa en Inicio</span>
          <TarjetaAnuncio titulo={vista.titulo || "Título del anuncio"} texto={vista.texto || "El texto que verán los alumnos en Inicio."} enlace={vista.enlace || null} vista />
        </section>
      </div>

      {lista.length ? (
        <div className="envoltura-tabla glass anuncios-lista">
          <table className="tabla">
            <thead><tr><th>Anuncio</th><th className="oc">Desde</th><th className="oc">Hasta</th><th>Estado</th><th /></tr></thead>
            <tbody>
              {lista.map((a) => {
                const [t, c] = estado(a);
                return (
                  <tr key={a.id}>
                    <td><b>{a.titulo}</b><br /><small className="tenue">{a.texto}</small></td>
                    <td className="oc">{dia(a.desde)}</td>
                    <td className="oc">{dia(a.hasta)}</td>
                    <td><span className={`tipo ${c}`}>{t}</span></td>
                    <td><button type="button" className="btn-sec peque" disabled={cambiando} onClick={() => cambiar(a.id, !a.activo)}>{a.activo ? "Apagar" : "Encender"}</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : <p className="panel-vacio">Todavía no hay anuncios.</p>}
    </>
  );
}
