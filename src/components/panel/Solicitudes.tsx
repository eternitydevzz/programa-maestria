"use client";
// Panel → Solicitudes: tabla con casillas (aprobar en lote eligiendo plan y fecha de fin), rechazar y alta a mano.
// El rol no se elige aquí: solo en Equipo (plan principal §8.2).
import { useActionState, useState, useTransition } from "react";
import { altaManual, aprobarSolicitudes, darAccesoGratis, rechazarSolicitud } from "@/lib/acciones/panel";

export type FilaSolicitud = { id: string; nombre: string; email: string; whatsapp: string | null; creado_en: string; email_verificado_en: string | null };

const fecha = (iso: string) => new Date(iso).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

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

  if (!filas.length) return <p className="panel-vacio">No hay solicitudes pendientes. Te llega un email cuando alguien verifique su email.</p>;

  return (
    <form action={accion} className="panel-form">
      <div className="envoltura-tabla glass">
        <table className="tabla">
          <thead>
            <tr>
              <th />
              <th>Nombre</th>
              <th>Email</th>
              <th>WhatsApp</th>
              <th>Enviada</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {filas.map((s) => (
              <tr key={s.id}>
                <td>
                  <input type="checkbox" name="ids" value={s.id} checked={marcadas.includes(s.id)} onChange={() => alternar(s.id)} aria-label={`Seleccionar a ${s.nombre}`} />
                </td>
                <td>{s.nombre}</td>
                <td>{s.email}</td>
                <td>{s.whatsapp ?? "—"}</td>
                <td>{fecha(s.creado_en)}</td>
                <td>
                  <button type="button" className="btn-sec peque" onClick={() => rechazar(s.id, s.nombre)} disabled={rechazando}>
                    Rechazar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="panel-aprobar glass">
        <label>
          <span>Plan</span>
          <select name="plan" defaultValue="membresia">
            <option value="membresia">Club Código Maestria</option>
            <option value="completo">Programa completo</option>
          </select>
        </label>
        <label>
          <span>Fecha de fin (vacío = Club mientras pague; completo, 6 meses)</span>
          <input type="date" name="acceso_hasta" />
        </label>
        <button type="submit" className="btn" disabled={aprobando || !marcadas.length}>
          {aprobando ? "Aprobando…" : `Aprobar seleccionados (${marcadas.length})`}
        </button>
      </div>
      <p className="panel-aviso" role="status">
        {r && (r.ok ? `${r.datos.aprobadas} aprobadas. Les llega el email para crear su contraseña.${r.datos.errores.length ? ` Errores: ${r.datos.errores.join(" ")}` : ""}` : r.error.mensaje)}
        {aviso && ` ${aviso}`}
      </p>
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
