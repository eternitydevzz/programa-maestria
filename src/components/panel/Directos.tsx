"use client";
// Panel → Directos (plan §8.6b, maqueta panel-gestion.html?tab=directos): «Nueva sesión» y «Crear la serie L/X/V…», la
// tabla con fecha (Nueva York), sesión, tipo, grabación y cuántos entraron, y las respuestas de «¿Qué te gustaría ver?»
// de cada sesión. El enlace de la sala por defecto, abajo. Escribe el admin; el resto del equipo lo ve.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { borrarDirecto, crearDirecto, crearSerie, guardarGrabacion, guardarSalaPorDefecto } from "@/lib/acciones/directos";
import type { DirectoEquipo } from "@/lib/datos/directos";

const enNY = (iso: string) => new Date(iso).toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "America/New_York" });
const hoyNY = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());

type Props = {
  directos: DirectoEquipo[];
  enlacePorDefecto: string | null;
  modulos: { id: string; codigo: string; titulo: string }[];
  abierto: string | null;
  respuestas: { nombre: string; que_quiere_ver: string; fecha: string }[];
  esAdmin: boolean;
};

function Grabacion({ d, esAdmin, ahora }: { d: DirectoEquipo; esAdmin: boolean; ahora: number }) {
  const router = useRouter();
  const [editando, setEditando] = useState(false);
  const [valor, setValor] = useState(d.grabacion_bunny_id ?? "");
  const [aviso, setAviso] = useState("");
  const [guardando, empezar] = useTransition();
  if (!esAdmin || !editando) {
    return (
      <span className="grab-celda">
        {d.grabacion_bunny_id ? <span className="tipo verde">Subida</span> : "—"}
        {esAdmin && new Date(d.inicio).getTime() < ahora && <button type="button" className="enlace-azul" onClick={() => setEditando(true)}>{d.grabacion_bunny_id ? "Cambiar" : "Añadir"}</button>}
      </span>
    );
  }
  return (
    <span className="grab-celda">
      <input value={valor} onChange={(e) => setValor(e.target.value)} placeholder="ID del vídeo en Bunny" aria-label="ID del vídeo en Bunny" maxLength={80} />
      <button type="button" className="btn-sec peque" disabled={guardando} onClick={() => empezar(async () => {
        const r = await guardarGrabacion(d.id, valor);
        if (r.ok) { setEditando(false); router.refresh(); } else setAviso(r.error.mensaje);
      })}>Guardar</button>
      {aviso && <small className="tenue">{aviso}</small>}
    </span>
  );
}

export function Directos({ directos, enlacePorDefecto, modulos, abierto, respuestas, esAdmin }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<"" | "nueva" | "serie">("");
  const [rNueva, nueva, creando] = useActionState(crearDirecto, null);
  const [rSerie, serie, creandoSerie] = useActionState(crearSerie, null);
  const [rSala, sala, guardandoSala] = useActionState(guardarSalaPorDefecto, null);
  const [borrando, empezar] = useTransition();
  const elegido = directos.find((d) => d.id === abierto) ?? null;
  const [ahora] = useState(() => Date.now());   // una vez al abrir la página (React no deja leer el reloj al pintar)
  const proximos = directos.filter((d) => new Date(d.inicio).getTime() + d.duracion_min * 60_000 >= ahora);
  const pasados = directos.filter((d) => new Date(d.inicio).getTime() + d.duracion_min * 60_000 < ahora).reverse();

  const fila = (d: DirectoEquipo) => (
    <tr key={d.id} className={d.id === abierto ? "abierta" : undefined}>
      <td>{enNY(d.inicio)}</td>
      <td><b>{d.titulo}</b>{d.host && <><br /><small className="tenue">con {d.host}</small></>}</td>
      <td className="oc"><span className={`tipo ${d.tipo === "especial" ? "morado" : ""}`}>{d.tipo === "especial" ? "Especial" : "Semanal"}</span></td>
      <td className="oc"><Grabacion d={d} esAdmin={esAdmin} ahora={ahora} /></td>
      <td className="num">{d.entraron || "—"}</td>
      <td className="acciones-directo">
        <Link href={`/admin/directos?id=${d.id}`} scroll={false} className="enlace-mas">Respuestas ({d.entraron})</Link>
        {esAdmin && d.entraron === 0 && new Date(d.inicio).getTime() > ahora && (
          <button type="button" className="enlace-rojo" disabled={borrando} onClick={() => window.confirm(`¿Borrar «${d.titulo}» del ${enNY(d.inicio)}?`) && empezar(async () => { await borrarDirecto(d.id); router.refresh(); })}>Borrar</button>
        )}
      </td>
    </tr>
  );

  return (
    <>
      {esAdmin && (
        <div className="barra-alta izquierda">
          <button type="button" className="btn" aria-expanded={form === "nueva"} onClick={() => setForm(form === "nueva" ? "" : "nueva")}>Nueva sesión</button>
          <button type="button" className="btn-sec" aria-expanded={form === "serie"} onClick={() => setForm(form === "serie" ? "" : "serie")}>Crear la serie L/X/V…</button>
        </div>
      )}
      {form === "nueva" && (
        <form action={nueva} className="t glass form-directo">
          <span className="mono">Nueva sesión · hora de Nueva York</span>
          <div className="campos-directo">
            <label className="campo">Título<input name="titulo" required minLength={2} maxLength={120} placeholder="Preguntas y respuestas" /></label>
            <label className="campo">Tipo<select name="tipo" defaultValue="semanal"><option value="semanal">Semanal</option><option value="especial">Especial</option></select></label>
            <label className="campo">Host <small>(opcional)</small><input name="host" maxLength={80} /></label>
            <label className="campo">Fecha<input type="date" name="fecha" required defaultValue={hoyNY()} /></label>
            <label className="campo">Hora (NY)<input type="time" name="hora" required defaultValue="19:00" /></label>
            <label className="campo">Duración (min)<input type="number" name="duracion_min" min={15} max={240} defaultValue={60} /></label>
            <label className="campo">Enlace de la sala <small>(vacío = el de por defecto)</small><input name="enlace_sala" maxLength={500} placeholder="https://…" /></label>
            <label className="campo">Módulo <small>(opcional)</small>
              <select name="modulo_id" defaultValue=""><option value="">—</option>{modulos.map((m) => <option key={m.id} value={m.id}>{m.codigo} · {m.titulo}</option>)}</select>
            </label>
          </div>
          <label className="campo">Descripción <small>(opcional)</small><textarea name="descripcion" rows={2} maxLength={1000} /></label>
          <button type="submit" className="btn" disabled={creando}>{creando ? "Creando…" : "Crear sesión"}</button>
          <p className="panel-aviso" role="status">{rNueva && (rNueva.ok ? "Sesión creada." : rNueva.error.mensaje)}</p>
        </form>
      )}
      {form === "serie" && (
        <form action={serie} className="t glass form-directo">
          <span className="mono">Serie L · X · V · 7 PM de Nueva York</span>
          <div className="dos-campos">
            <label className="campo">Desde<input type="date" name="desde" required defaultValue={hoyNY()} /></label>
            <label className="campo">Semanas<input type="number" name="semanas" min={1} max={26} defaultValue={8} required /></label>
          </div>
          <button type="submit" className="btn" disabled={creandoSerie}>{creandoSerie ? "Creando…" : "Crear la serie"}</button>
          <p className="panel-aviso" role="status">{rSerie && (rSerie.ok ? `${rSerie.datos.creados} directos creados${rSerie.datos.saltados ? ` (${rSerie.datos.saltados} ya existían)` : ""}.` : rSerie.error.mensaje)}</p>
        </form>
      )}

      <div className="dos-col directos-col">
        <div className="columna">
          {proximos.length ? (
            <div className="envoltura-tabla glass">
              <table className="tabla">
                <thead><tr><th>Fecha (NY)</th><th>Sesión</th><th className="oc">Tipo</th><th className="oc">Grabación</th><th>Entraron</th><th /></tr></thead>
                <tbody>{proximos.map(fila)}</tbody>
              </table>
            </div>
          ) : <p className="panel-vacio">No hay directos programados. Crea la serie L/X/V para las próximas semanas.</p>}
          {!!pasados.length && (
            <>
              <span className="mono tenue">Sesiones pasadas</span>
              <div className="envoltura-tabla glass">
                <table className="tabla">
                  <thead><tr><th>Fecha (NY)</th><th>Sesión</th><th className="oc">Tipo</th><th className="oc">Grabación</th><th>Entraron</th><th /></tr></thead>
                  <tbody>{pasados.map(fila)}</tbody>
                </table>
              </div>
            </>
          )}
        </div>
        <div className="columna">
          <section className="t glass">
            <span className="mono">¿Qué te gustaría ver en esta clase?</span>
            {elegido ? (
              <>
                <h3>{elegido.titulo} · {enNY(elegido.inicio)}</h3>
                {respuestas.length ? (
                  <div className="lista-p">{respuestas.map((x, i) => <div key={i}><span className="resp"><b>{x.nombre}</b>{x.que_quiere_ver}</span></div>)}</div>
                ) : <p>Todavía nadie ha entrado a esta sesión.</p>}
              </>
            ) : <p>Abre «Respuestas» de una sesión para leer lo que piden los alumnos antes de empezar.</p>}
          </section>
          {esAdmin && (
            <form action={sala} className="t glass">
              <span className="mono">Sala por defecto</span>
              <label className="campo">Enlace de la sala <small>(Zoom, Meet…; cada sesión puede tener el suyo)</small>
                <input name="enlace" defaultValue={enlacePorDefecto ?? ""} maxLength={500} placeholder="https://…" />
              </label>
              <button type="submit" className="btn-sec" disabled={guardandoSala}>Guardar</button>
              <p className="panel-aviso" role="status">{rSala ? (rSala.ok ? "Guardado." : rSala.error.mensaje) : !enlacePorDefecto && "Sin enlace: «Unirme» dice «La sala todavía no está lista»."}</p>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
