"use client";
// Perfil → «Cambiar email →» (Cristian, 1 nov): se abre aquí mismo, como «Cambiar contraseña». Supabase manda un enlace
// al email nuevo y el email cambia al pulsarlo (vuelve a /perfil?email=cambiado). Se abre sola con /perfil#email
// (el botón «Cambiar email» del aviso de rebote).
import { useActionState, useState, useSyncExternalStore } from "react";
import { cambiarEmail } from "@/lib/acciones/perfil-datos";

// La franja «Tu email no es válido» lleva a /perfil#email: si ya estás en el perfil solo cambia el #
const escucharHash = (aviso: () => void) => {
  window.addEventListener("hashchange", aviso);
  return () => window.removeEventListener("hashchange", aviso);
};

export function CambiarEmail() {
  // La URL al llegar: ?email=cambiado | caducado (vuelve del enlace) y #email (ábrelo). En el servidor, vacía.
  const url = useSyncExternalStore(escucharHash, () => window.location.search + window.location.hash, () => "");
  const vuelta = new URLSearchParams(url.split("#")[0]).get("email");
  const [aMano, setAbierto] = useState<boolean | null>(null);
  const abierto = aMano ?? (url.endsWith("#email") && vuelta !== "cambiado");
  const [r, cambiar, enviando] = useActionState(cambiarEmail, null);

  if (!abierto)
    return (
      <div id="email" className="fila-botones">
        <button type="button" className="enlace" onClick={() => setAbierto(true)} aria-expanded={false}>Cambiar email →</button>
        {vuelta === "cambiado" && <span className="tipo verde" role="status">Email cambiado ✓</span>}
      </div>
    );
  return (
    <form id="email" action={cambiar} className="forma niv-clave">
      <label className="campo">Email nuevo<input name="email" type="email" autoComplete="email" required maxLength={200} /></label>
      <div className="fila-botones">
        <button type="submit" className="btn-sec" disabled={enviando}>{enviando ? "Enviando…" : "Cambiar email"}</button>
        <button type="button" className="enlace" onClick={() => setAbierto(false)}>Cancelar</button>
        {r && !r.ok && <p className="panel-aviso" role="alert">{r.error.mensaje}</p>}
        {!r && vuelta === "caducado" && <p className="panel-aviso" role="alert">Ese enlace caducó o ya se usó. Pide otro aquí.</p>}
      </div>
      {r?.ok && <p className="tipo verde" role="status">Te hemos enviado un enlace a {r.datos.email}. Tu email cambia cuando lo pulses.</p>}
    </form>
  );
}
