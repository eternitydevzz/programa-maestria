"use client";
// Aviso de cookies (§7.19, alumnos de la UE). Texto provisional hasta que el abogado dé el definitivo (§11): solo
// usamos cookies técnicas de sesión. «Entendido» lo recuerda en este navegador (localStorage; si el navegador lo
// bloquea, se oculta hasta recargar). En el servidor no se pinta: así no hay saltos al hidratar.
import { useSyncExternalStore } from "react";

const CLAVE = "cm-aviso-cookies";
let cerradoAhora = false;
const oyentes = new Set<() => void>();

function visto(): boolean {
  if (cerradoAhora) return true;
  try {
    return localStorage.getItem(CLAVE) === "1";
  } catch {
    return false;
  }
}
function suscribir(aviso: () => void) {
  oyentes.add(aviso);
  return () => { oyentes.delete(aviso); };
}

export function AvisoCookies() {
  const oculto = useSyncExternalStore(suscribir, visto, () => true);
  if (oculto) return null;
  const entendido = () => {
    cerradoAhora = true;
    try {
      localStorage.setItem(CLAVE, "1");
    } catch {
      // Sin almacenamiento (modo privado o bloqueado): se oculta igual hasta recargar
    }
    oyentes.forEach((o) => o());
  };
  return (
    <div className="aviso-cookies glass" role="region" aria-label="Aviso de cookies">
      <p>
        <b>Solo cookies técnicas.</b> Usamos las cookies necesarias para mantener tu sesión abierta. Sin publicidad ni analítica. <a href="/privacidad#cookies">Más información</a>
      </p>
      <button type="button" className="btn" onClick={entendido}>Entendido</button>
    </div>
  );
}
