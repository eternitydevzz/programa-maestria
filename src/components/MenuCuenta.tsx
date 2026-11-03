"use client";
// Menú del avatar en la cabecera (Cristian, 3 nov): al pulsar la foto se abre con el nombre, «Mi perfil», «Ver como
// alumno» (solo editor y admin) y «Cerrar sesión». Se cierra al pulsar fuera, con Escape o al elegir algo.
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { salir } from "@/lib/acciones/acceso";

type Props = { nombre: string; email: string; avatar: ReactNode; verComo?: ReactNode; simulando?: boolean };

export function MenuCuenta({ nombre, email, avatar, verComo, simulando = false }: Props) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierto(false); };
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") setAbierto(false); };
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla);
    return () => { document.removeEventListener("pointerdown", fuera); document.removeEventListener("keydown", tecla); };
  }, [abierto]);

  return (
    <div className="micuenta" ref={caja}>
      <button type="button" className="micuenta-boton" aria-haspopup="menu" aria-expanded={abierto} aria-label={`Tu cuenta: ${nombre}`} onClick={() => setAbierto((a) => !a)}>
        {avatar}
        {simulando && <i className="micuenta-sim" title="Estás viendo como alumno" />}
      </button>
      {/* Montado siempre (solo se oculta): así la ventana de «Ver como alumno», que se abre desde aquí, no se cierra con él */}
      <div className="micuenta-menu glass" role="menu" hidden={!abierto}>
        <div className="micuenta-quien"><b>{nombre}</b><small>{email}</small></div>
        <Link role="menuitem" href="/perfil" onClick={() => setAbierto(false)}><Icon nombre="usuario" /> Mi perfil</Link>
        {verComo && <div className="micuenta-vercomo">{verComo}</div>}
        <form action={salir}>
          <button type="submit" role="menuitem"><Icon nombre="izquierda" /> Cerrar sesión</button>
        </form>
      </div>
    </div>
  );
}
