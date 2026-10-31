"use client";
// Perfil → «Cambiar contraseña →»: se abre aquí mismo (nueva y repetir, mínimo 10 caracteres como el alta).
import { useActionState, useState } from "react";
import { cambiarClave } from "@/lib/acciones/perfil-datos";

export function CambiarClave() {
  const [abierto, setAbierto] = useState(false);
  const [r, cambiar, cambiando] = useActionState(cambiarClave, null);
  if (!abierto) return <button type="button" className="enlace" onClick={() => setAbierto(true)} aria-expanded={false}>Cambiar contraseña →</button>;
  return (
    <form action={cambiar} className="forma niv-clave">
      <div className="dos-c">
        <label className="campo">Contraseña nueva<input name="clave" type="password" autoComplete="new-password" required minLength={10} /></label>
        <label className="campo">Repítela<input name="repetir" type="password" autoComplete="new-password" required minLength={10} /></label>
      </div>
      <div className="fila-botones">
        <button type="submit" className="btn-sec" disabled={cambiando}>{cambiando ? "Cambiando…" : "Cambiar contraseña"}</button>
        <button type="button" className="enlace" onClick={() => setAbierto(false)}>Cancelar</button>
        {r?.ok && <span className="tipo verde" role="status">Contraseña cambiada ✓</span>}
        {r && !r.ok && <p className="panel-aviso" role="alert">{r.error.mensaje}</p>}
      </div>
    </form>
  );
}
