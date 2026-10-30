"use client";
// Perfil → avisos por email y «Mis datos» (§16 del plan): descargar los datos (JSON) y pedir que se borren (lo aprueba el
// admin; Cristian, 31 oct). El interruptor es el .interruptor + .sw de maquetas/perfil.html (uno: la base tiene un solo
// avisos_email; los emails obligatorios salen siempre).
import { useActionState, useState, useTransition } from "react";
import { guardarAvisosEmail, pedirBorrado } from "@/lib/acciones/mis-datos";

export function AvisosEmail({ activo: inicial }: { activo: boolean }) {
  const [activo, setActivo] = useState(inicial);
  const [aviso, setAviso] = useState("");
  const [guardando, empezar] = useTransition();
  const cambiar = () => {
    const nuevo = !activo;
    setActivo(nuevo);
    empezar(async () => {
      const r = await guardarAvisosEmail(nuevo);
      if (!r.ok) { setActivo(!nuevo); setAviso(r.error.mensaje); } else setAviso("Guardado ✓");
    });
  };
  return (
    <section className="panel-alta glass" id="avisos">
      <span className="mono">Avisos por email</span>
      <button type="button" role="switch" aria-checked={activo} className="interruptor" onClick={cambiar} disabled={guardando}>
        Módulos nuevos, entregables revisados y recordatorios
        <span className={`sw${activo ? "" : " no"}`} aria-hidden="true" />
      </button>
      <small className="tenue">Los avisos de pago, de acceso y de seguridad te llegan siempre.</small>
      {aviso && <p className="panel-aviso" role="status">{aviso}</p>}
    </section>
  );
}

export function MisDatos({ pedido }: { pedido: string | null }) {
  const [r, pedir, pidiendo] = useActionState(pedirBorrado, null);
  const [abierto, setAbierto] = useState(false);
  const yaPedido = pedido || r?.ok;
  return (
    <section className="panel-alta glass" id="mis-datos">
      <span className="mono">Mis datos</span>
      <p>Descarga todo lo tuyo (perfil, progreso, notas, entregables, puntos y preguntas a Maestro) o pide que lo borremos.</p>
      <div className="fila-botones">
        <a className="btn-sec" href="/api/mis-datos" download>Descargar mis datos</a>
        {!yaPedido && <button type="button" className="btn-sec rojo" onClick={() => setAbierto((a) => !a)} aria-expanded={abierto}>Pedir que se borren</button>}
      </div>
      {yaPedido ? (
        <p className="panel-aviso" role="status">Has pedido que se borren tus datos{pedido ? ` el ${pedido}` : ""}. El equipo lo revisa y te escribe.</p>
      ) : abierto && (
        <form action={pedir} className="borrar-datos">
          <label className="campo">Motivo <small>(opcional)</small><textarea name="motivo" rows={2} maxLength={500} /></label>
          <label className="casilla"><input type="checkbox" name="confirmo" required /> Entiendo que se borra mi cuenta, mi progreso y mis notas, y que no se puede deshacer. Los pagos se quedan en Stripe por obligación contable.</label>
          <button type="submit" className="btn-sec rojo" disabled={pidiendo}>{pidiendo ? "Enviando…" : "Enviar la petición"}</button>
          {r && !r.ok && <p className="panel-aviso" role="alert">{r.error.mensaje}</p>}
        </form>
      )}
    </section>
  );
}
