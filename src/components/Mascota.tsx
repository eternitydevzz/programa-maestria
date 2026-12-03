"use client";
// Mascota «Maestro» (rebranding, 3 dic; idea del template C-02): sustituye al botón «Pregúntale a Maestro». Reposa, saluda
// al pasar el ratón y se pone contenta al abrir un panel con accesos. Lleva también la clase .flota-maestro para heredar
// dónde se esconde o sube (cookies, barra móvil de la clase, composer de la Comunidad, «Pon tu foto», «Antes de empezar»).
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type AccesoMascota = { href: string; texto: string };
const SPRITE = (n: "idle" | "hover" | "open") => `/marca/mascota/mascota-${n}.webp`;
const CLAVE_SALUDO = "cm-mascota-saludo";

export function Mascota({ accesos }: { accesos: AccesoMascota[] }) {
  const [abierta, setAbierta] = useState(false);
  const [encima, setEncima] = useState(false);
  const [saludo, setSaludo] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);

  // El saludo sale una vez por sesión, unos 4 s (antes tapaba tarjetas si se quedaba fijo)
  useEffect(() => {
    let visto = true;
    try { visto = sessionStorage.getItem(CLAVE_SALUDO) === "1"; sessionStorage.setItem(CLAVE_SALUDO, "1"); } catch { /* sin almacenamiento: no saluda */ }
    if (visto) return;
    const a = setTimeout(() => setSaludo(true), 900);
    const b = setTimeout(() => setSaludo(false), 4700);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);

  // Se cierra con Escape o al tocar fuera
  useEffect(() => {
    if (!abierta) return;
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") setAbierta(false); };
    const fuera = (e: MouseEvent) => { if (!raiz.current?.contains(e.target as Node)) setAbierta(false); };
    addEventListener("keydown", tecla); addEventListener("click", fuera);
    return () => { removeEventListener("keydown", tecla); removeEventListener("click", fuera); };
  }, [abierta]);

  return (
    <div ref={raiz} className="flota-maestro mascota" data-abierta={abierta ? "1" : "0"}>
      {abierta && (
        <div className="mascota-panel" role="dialog" aria-label="Accesos de Maestro">
          <b>¿Por dónde empezamos?</b>
          {accesos.map((a) => <Link key={a.href} href={a.href} onClick={() => setAbierta(false)}>{a.texto}</Link>)}
        </div>
      )}
      <span className={`mascota-saludo${saludo && !abierta ? " ver" : ""}`} aria-hidden="true">¿Te ayudo? Pregúntale a Maestro</span>
      <button type="button" className="mascota-boton" aria-label={abierta ? "Cerrar los accesos de Maestro" : "Abrir los accesos de Maestro"} aria-expanded={abierta}
        onClick={() => { setAbierta(!abierta); setSaludo(false); }} onMouseEnter={() => setEncima(true)} onMouseLeave={() => setEncima(false)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- 3 poses pequeñas (31 KB), sin optimizador */}
        <img src={SPRITE(abierta ? "open" : encima ? "hover" : "idle")} alt="" width={120} height={120} />
      </button>
      {/* Precarga de las otras poses para que no parpadee al cambiar */}
      <link rel="preload" as="image" href={SPRITE("hover")} />
      <link rel="preload" as="image" href={SPRITE("open")} />
    </div>
  );
}
