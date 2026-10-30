"use client";
// Panel → Equipo (plan §8.7, maqueta panel-gestion.html?tab=equipo): t glass form-equipo para invitar con rol y la tabla
// de personas con «Quitar». Debajo, el registro de seguridad (§16; Cristian, 31 oct): entradas fallidas, accesos denegados
// al panel y cambios de rol, sin datos sensibles.
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { invitarEquipo, quitarEquipo } from "@/lib/acciones/equipo";

const ROL: Record<string, [string, string, string]> = {
  admin: ["Admin", "", "Todo"],
  editor: ["Editor", "morado", "Contenido y Sistemas · no ve emails ni WhatsApp"],
  revisor: ["Revisor", "gris", "Entregables · ficha de alumno solo para leer"],
};
const ACCION: Record<string, [string, string]> = {
  entrada_fallida: ["Entrada fallida", "rojo"],
  acceso_denegado: ["Acceso denegado al panel", "naranja"],
  cambio_rol: ["Cambio de rol", ""],
};
const fecha = (iso: string) => new Date(iso).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/New_York" });

type Props = {
  yo: string;
  equipo: { id: string; nombre: string; email: string; rol: string }[];
  registro: { accion: string; objeto: string; fecha: string; quien: string | null }[];
};

export function Equipo({ yo, equipo, registro }: Props) {
  const router = useRouter();
  const [r, invitar, invitando] = useActionState(invitarEquipo, null);
  const [aviso, setAviso] = useState("");
  const [quitando, empezar] = useTransition();
  const quitar = (id: string, nombre: string) => {
    if (!window.confirm(`¿Quitar a ${nombre} del equipo? Pierde el acceso; su cuenta no se borra.`)) return;
    empezar(async () => {
      const x = await quitarEquipo(id);
      setAviso(x.ok ? `${nombre} ya no es del equipo.` : x.error.mensaje);
      router.refresh();
    });
  };

  return (
    <>
      <form action={invitar} className="t glass form-equipo">
        <label className="campo">Nombre<input name="nombre" required minLength={2} maxLength={80} placeholder="Laura Gómez" /></label>
        <label className="campo">Email<input name="email" type="email" required maxLength={200} placeholder="laura@ejemplo.com" /></label>
        <label className="campo">Rol
          <select name="rol" defaultValue="editor"><option value="editor">Editor</option><option value="revisor">Revisor</option><option value="admin">Admin</option></select>
        </label>
        <button type="submit" className="btn" disabled={invitando}>{invitando ? "Invitando…" : "Invitar"}</button>
      </form>
      <p className="panel-aviso" role="status">
        {r && (r.ok ? (r.datos.nueva ? "Invitación enviada: le llega el email para crear su contraseña." : "Ya tenía cuenta: le hemos cambiado el rol.") : r.error.mensaje)}
        {aviso && ` ${aviso}`}
      </p>

      <div className="envoltura-tabla glass">
        <table className="tabla">
          <thead><tr><th>Persona</th><th>Rol</th><th className="oc">Qué puede hacer</th><th /></tr></thead>
          <tbody>
            {equipo.map((p) => (
              <tr key={p.id}>
                <td>{p.nombre}<br /><small className="tenue">{p.email}</small></td>
                <td><span className={`tipo ${ROL[p.rol]?.[1] ?? ""}`}>{ROL[p.rol]?.[0] ?? p.rol}</span></td>
                <td className="oc">{ROL[p.rol]?.[2]}</td>
                <td>{p.id !== yo && <button type="button" className="enlace-rojo" disabled={quitando} onClick={() => quitar(p.id, p.nombre)}>Quitar</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="titulo-sec">
        <div><span className="mono">Seguridad</span><h2>Registro de seguridad</h2></div>
      </div>
      {registro.length ? (
        <div className="envoltura-tabla glass">
          <table className="tabla">
            <thead><tr><th>Cuándo (NY)</th><th>Qué</th><th className="oc">Sobre</th><th className="oc">Quién</th></tr></thead>
            <tbody>
              {registro.map((x, i) => (
                <tr key={i}>
                  <td>{fecha(x.fecha)}</td>
                  <td><span className={`tipo ${ACCION[x.accion]?.[1] ?? ""}`}>{ACCION[x.accion]?.[0] ?? x.accion}</span></td>
                  <td className="oc mono-peque">{x.objeto}</td>
                  <td className="oc">{x.quien ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="panel-vacio">Sin incidencias: aquí salen las entradas fallidas, los accesos denegados al panel y los cambios de rol.</p>}
    </>
  );
}
