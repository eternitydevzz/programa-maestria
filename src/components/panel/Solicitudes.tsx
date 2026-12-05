"use client";
// Panel → Solicitudes: aprobar en lote eligiendo plan y fecha de fin, rechazar y alta a mano. Rebranding (Cristian, 5 dic;
// maqueta panel-solicitudes-v2.html): tarjetas que se marcan, «espera desde hace N días» (ámbar a partir de 2) y una barra
// con las elegidas, el plan, la fecha y «Dar acceso a N». Misma acción de servidor que antes.
// El rol no se elige aquí: solo en Equipo (plan principal §8.2). Mismo HTML que maquetas/panel-alumnos.html?ver=solicitudes.
// Los formularios de alta a mano y acceso gratis se abren desde Alumnos (como la maqueta).
import { useActionState, useState, useTransition } from "react";
import { altaManual, aprobarSolicitudes, darAccesoGratis, rechazarSolicitud } from "@/lib/acciones/panel";
import { Icon } from "@/components/Icon";
import { Mini } from "./Alumnos";

export type FilaSolicitud = { id: string; nombre: string; email: string; whatsapp: string | null; creado_en: string; email_verificado_en: string | null };

const fecha = (iso: string) => new Date(iso).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const diasDesde = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000));
const espera = (d: number) => (d === 0 ? "Desde hoy" : d === 1 ? "Desde ayer" : `Espera desde hace ${d} días`);

export function TablaSolicitudes({ filas }: { filas: FilaSolicitud[] }) {
  const [r, accion, aprobando] = useActionState(aprobarSolicitudes, null);
  const [marcadas, setMarcadas] = useState<string[]>([]);
  const [aviso, setAviso] = useState("");
  const [rechazando, empezar] = useTransition();
  const alternar = (id: string) => setMarcadas((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));

  const rechazar = (id: string, nombre: string) => {
    const motivo = window.prompt(`Rechazar la solicitud de ${nombre}. Motivo (opcional, le llega por email):`);
    if (motivo === null) return;
    empezar(async () => {
      const res = await rechazarSolicitud(id, motivo);
      setAviso(res.ok ? `Solicitud de ${nombre} rechazada.` : res.error.mensaje);
    });
  };

  const [busca, setBusca] = useState("");
  if (!filas.length) return <p className="panel-vacio">No hay solicitudes pendientes. Te llega un email cuando alguien verifique su email.</p>;
  const q = busca.trim().toLowerCase();
  const vista = q ? filas.filter((s) => `${s.nombre} ${s.email}`.toLowerCase().includes(q)) : filas;

  return (
    <form action={accion} className="panel-form sl">
      <label className="buscar sl-buscar"><Icon nombre="buscar" />
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nombre o email" aria-label="Buscar solicitud por nombre o email" />
      </label>
      {/* Las marcadas que la búsqueda esconde siguen enviándose */}
      {marcadas.filter((id) => !vista.some((s) => s.id === id)).map((id) => <input key={id} type="hidden" name="ids" value={id} />)}
      <div className="sl-rejilla">
        {vista.map((s) => {
          const d = diasDesde(s.creado_en);
          const on = marcadas.includes(s.id);
          return (
            <div key={s.id} className={`sl-tarjeta${on ? " on" : ""}`}>
              <label className="sl-cab">
                <Mini f={s} />
                <span className="sl-quien"><b>{s.nombre}</b><small>{s.email}</small></span>
                <input type="checkbox" name="ids" value={s.id} checked={on} onChange={() => alternar(s.id)} aria-label={`Elegir a ${s.nombre}`} />
              </label>
              <div className="sl-etiquetas" suppressHydrationWarning>
                <span className={`sl-espera${d >= 2 ? " vieja" : ""}`} title={fecha(s.creado_en)}>{espera(d)}</span>
                {s.email_verificado_en ? <span className="tipo verde">Email verificado</span> : <span className="tipo gris">Email sin verificar</span>}
              </div>
              <div className="sl-pie">
                <span>{s.whatsapp ?? "Sin WhatsApp"}</span>
                <button type="button" className="enlace-rojo" onClick={() => rechazar(s.id, s.nombre)} disabled={rechazando}>Rechazar</button>
              </div>
            </div>
          );
        })}
        {!vista.length && <p className="panel-vacio">Nadie coincide con la búsqueda.</p>}
      </div>
      <div className="sl-barra">
        <span className="sl-cuenta"><b>{marcadas.length}</b> {marcadas.length === 1 ? "elegida" : "elegidas"}</span>
        <label className="campo">Plan
          <select name="plan" defaultValue="membresia">
            <option value="membresia">Club Código Maestria</option>
            <option value="completo">Programa completo</option>
          </select>
        </label>
        <label className="campo">Fecha de fin
          <input type="date" name="acceso_hasta" />
        </label>
        <button type="submit" className="btn" disabled={aprobando || !marcadas.length}>
          {aprobando ? "Aprobando…" : marcadas.length ? `Dar acceso a ${marcadas.length}` : "Elige al menos una"}
        </button>
      </div>
      <p className="panel-aviso" role="status">
        {r && (r.ok ? `${r.datos.aprobadas} aprobadas. Les llega el email para crear su contraseña.${r.datos.errores.length ? ` Errores: ${r.datos.errores.join(" ")}` : ""}` : r.error.mensaje)}
        {aviso && ` ${aviso}`}
      </p>
      <p className="vacio-nota">Fecha de fin vacía: el Club, mientras pague; el completo, 6 meses. Al aprobar: se crea la cuenta, le llega el email para crear su contraseña y el evento a GHL queda en la cola.</p>
    </form>
  );
}

export function FormAltaManual() {
  const [r, accion, enviando] = useActionState(altaManual, null);
  return (
    <form action={accion} className="panel-alta glass">
      <h3>Alta a mano</h3>
      <div className="panel-campos">
        <label>
          <span>Nombre y apellido</span>
          <input name="nombre" required minLength={2} maxLength={80} />
        </label>
        <label>
          <span>Email</span>
          <input name="email" type="email" required maxLength={200} />
        </label>
        <label>
          <span>WhatsApp (opcional)</span>
          <input name="whatsapp" type="tel" maxLength={25} placeholder="+34 600 000 000" />
        </label>
        <label>
          <span>Plan</span>
          <select name="plan" defaultValue="membresia">
            <option value="membresia">Club Código Maestria</option>
            <option value="completo">Programa completo</option>
          </select>
        </label>
        <label>
          <span>Fecha de inicio (vacío = hoy; mueve su drip)</span>
          <input type="date" name="fecha_inicio" />
        </label>
        <label>
          <span>Fecha de fin (opcional)</span>
          <input type="date" name="acceso_hasta" />
        </label>
      </div>
      <label className="casilla">
        <input type="checkbox" name="enviar_email" defaultChecked /> Enviar el email de acceso (crear contraseña)
      </label>
      <button type="submit" className="btn" disabled={enviando}>
        {enviando ? "Creando…" : "Dar de alta"}
      </button>
      <p className="panel-aviso" role="status">
        {r && (r.ok ? "Alumno dado de alta." : r.error.mensaje)}
      </p>
    </form>
  );
}

export function FormAccesoGratis() {
  const [r, accion, enviando] = useActionState(darAccesoGratis, null);
  return (
    <form action={accion} className="panel-alta glass">
      <h3>Dar acceso gratis</h3>
      <div className="panel-campos">
        <label>
          <span>Nombre y apellido</span>
          <input name="nombre" required minLength={2} maxLength={80} />
        </label>
        <label>
          <span>Email</span>
          <input name="email" type="email" required maxLength={200} />
        </label>
        <label>
          <span>Plan</span>
          <select name="plan" defaultValue="membresia">
            <option value="membresia">Club Código Maestria</option>
            <option value="completo">Programa completo</option>
          </select>
        </label>
        <label>
          <span>Hasta el día (hora de Nueva York)</span>
          <input type="date" name="hasta" />
        </label>
      </div>
      <label className="casilla">
        <input type="checkbox" name="para_siempre" /> Para siempre
      </label>
      <button type="submit" className="btn" disabled={enviando}>
        {enviando ? "Guardando…" : "Dar acceso gratis"}
      </button>
      <p className="panel-aviso" role="status">
        {r && (r.ok ? "Acceso gratis guardado." : r.error.mensaje)}
      </p>
    </form>
  );
}
