"use client";
// El aviso en sí: en escritorio sale a los 1,2 s; en móvil, al bajar unos 400 px, para no tapar las insignias al entrar
// (Cristian, 30 oct). Con ✕ se cierra y esa clase no vuelve a salir en este navegador.
import Link from "next/link";
import { useEffect, useState } from "react";

const GUARDADO = "nueva-clase-cerrada";

export function AvisoNuevaClase({ clave, enlace, titulo, portada }: { clave: string; enlace: string; titulo: string; portada: string | null }) {
  const [ver, setVer] = useState(false);
  const [cerrada, setCerrada] = useState(true);

  useEffect(() => {
    let yaCerrada = false;
    try { yaCerrada = localStorage.getItem(GUARDADO) === clave; } catch { /* sin almacenamiento: se enseña */ }
    if (yaCerrada) return;
    setCerrada(false);
    if (!matchMedia("(max-width: 560px)").matches) {
      const t = setTimeout(() => setVer(true), 1200);
      return () => clearTimeout(t);
    }
    const alBajar = () => { if (scrollY > 400) { setVer(true); removeEventListener("scroll", alBajar); } };
    addEventListener("scroll", alBajar, { passive: true });
    return () => removeEventListener("scroll", alBajar);
  }, [clave]);

  if (cerrada) return null;
  const cerrar = (e: React.MouseEvent) => {
    e.preventDefault();
    setVer(false);
    try { localStorage.setItem(GUARDADO, clave); } catch { /* no pasa nada */ }
  };
  return (
    <Link className={`nuevo glass${ver ? " ver" : ""}`} href={enlace} aria-hidden={!ver} tabIndex={ver ? undefined : -1}>
      {portada ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={portada} alt="" />
      ) : (
        <span className="nuevo-sin" aria-hidden="true" />
      )}
      <div>
        <span className="mono"><span className="vivo" />Nueva clase</span>
        <strong>{titulo}</strong>
        <small>Ver la clase →</small>
      </div>
      <button type="button" className="cerrar" aria-label="Cerrar" onClick={cerrar}>×</button>
    </Link>
  );
}
