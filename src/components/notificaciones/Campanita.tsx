"use client";
// Campanita de la cabecera (plan §7.13): punto si hay avisos sin leer y desplegable con los últimos 10 + «Ver todos».
// La coloca el director en Shell.tsx (contrato 3). Se carga sola con una Server Action: no necesita props del layout.
// Vuelve a mirar al abrirla y al volver a la pestaña (sin sondeo continuo). Lee de /api/notificaciones (GET).
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Notificacion } from "@/lib/datos/notificaciones";
import { ListaNotificaciones } from "./ListaNotificaciones";

// El trazado de la maqueta (marca.js), con el mismo estilo que los iconos de Icon.tsx (que es del director)
function IconoCampana() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" />
    </svg>
  );
}

export function Campanita() {
  const [abierta, setAbierta] = useState(false);
  const [lista, setLista] = useState<Notificacion[] | null>(null);
  const [sinLeer, setSinLeer] = useState(0);
  const [error, setError] = useState("");
  const caja = useRef<HTMLDivElement>(null);
  const ruta = usePathname();

  const cargar = useCallback(async () => {
    const r = await fetch("/api/notificaciones", { cache: "no-store" })
      .then((res) => res.json() as Promise<{ ok: true; lista: Notificacion[]; sinLeer: number } | { ok: false; mensaje: string }>)
      .catch(() => ({ ok: false as const, mensaje: "No hemos podido cargar tus avisos." }));
    if (!r.ok) return setError(r.mensaje);
    setError("");
    setLista(r.lista);
    setSinLeer(r.sinLeer);
  }, []);

  // Al entrar, al cambiar de página y al volver a la pestaña
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga de datos del servidor al montar
    void cargar();
  }, [cargar, ruta]);
  useEffect(() => {
    const visible = () => document.visibilityState === "visible" && void cargar();
    document.addEventListener("visibilitychange", visible);
    return () => document.removeEventListener("visibilitychange", visible);
  }, [cargar]);

  // Cerrar con Esc o tocando fuera
  useEffect(() => {
    if (!abierta) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAbierta(false);
    const fuera = (e: MouseEvent) => !caja.current?.contains(e.target as Node) && setAbierta(false);
    document.addEventListener("keydown", tecla);
    document.addEventListener("mousedown", fuera);
    return () => {
      document.removeEventListener("keydown", tecla);
      document.removeEventListener("mousedown", fuera);
    };
  }, [abierta]);

  return (
    <div className="campana" ref={caja}>
      <button
        type="button"
        className="redondo"
        aria-label={sinLeer ? `Avisos: ${sinLeer} sin leer` : "Avisos"}
        aria-expanded={abierta}
        onClick={() => {
          setAbierta((a) => !a);
          if (!abierta) void cargar();
        }}
      >
        <IconoCampana />
        {sinLeer > 0 && <span className="aviso" aria-hidden="true" />}
      </button>
      {abierta && (
        <div className="campana-caja glass" role="dialog" aria-label="Avisos">
          <div className="campana-cab">
            <span className="mono">Avisos</span>
            <Link href="/notificaciones" onClick={() => setAbierta(false)}>Ver todos</Link>
          </div>
          {error ? <p className="notif-error">{error}</p> : lista === null ? <p className="notif-vacio">Cargando…</p> : (
            <ListaNotificaciones lista={lista} alAbrir={() => setAbierta(false)} alMarcar={() => void cargar()} />
          )}
        </div>
      )}
    </div>
  );
}
