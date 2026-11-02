"use client";
// Modal en escritorio y hoja desde abajo en móvil (§4.5), con la lógica ya probada en el iPhone de la Biblioteca
// (web/programa.js, 27 oct): se cierra con ✕, tocando fuera o con Esc; en pantallas táctiles la página de detrás
// queda fija (en el iPhone «overflow: hidden» no la frena) y vuelve a su sitio al cerrar; con el dedo solo se
// desplaza la hoja; y si sale el teclado, la hoja sube justo encima de él.
import { useEffect, useRef, type ReactNode } from "react";

type Props = { abierto: boolean; onCerrar: () => void; etiquetadoPor?: string; ancho?: boolean; children: ReactNode };

export function Modal({ abierto, onCerrar, etiquetadoPor, ancho, children }: Props) {
  const velo = useRef<HTMLDivElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const cerrar = useRef(onCerrar);
  useEffect(() => {
    cerrar.current = onCerrar;
  }, [onCerrar]);

  useEffect(() => {
    if (!abierto) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && cerrar.current();
    addEventListener("keydown", tecla);

    // Bloqueo de la página de detrás
    const s = document.body.style;
    const tactil = matchMedia("(pointer: coarse)").matches;
    const guardado = scrollY;
    document.body.classList.add("con-popup");
    if (tactil) Object.assign(s, { position: "fixed", top: `-${guardado}px`, left: "0", right: "0", width: "100%" });

    // Con el dedo: el fondo no se arrastra; la hoja sí, pero sin pasar el arrastre a la página en los bordes
    let inicioY = 0;
    const v = velo.current;
    const alTocar = (e: TouchEvent) => { inicioY = e.touches[0].clientY; };
    const alMover = (e: TouchEvent) => {
      const c = caja.current;
      if (!c || !c.contains(e.target as Node)) return e.preventDefault();
      const bajando = e.touches[0].clientY > inicioY;
      const arriba = c.scrollTop <= 0;
      const abajo = c.scrollTop + c.clientHeight >= c.scrollHeight - 1;
      if ((bajando && arriba) || (!bajando && abajo)) e.preventDefault();
    };
    v?.addEventListener("touchstart", alTocar, { passive: true });
    v?.addEventListener("touchmove", alMover, { passive: false });

    // Teclado del iPhone: tapa la parte de abajo sin avisar; la hoja sube justo encima
    const vv = window.visualViewport;
    const ajustar = () => {
      const c = caja.current;
      if (!vv || !v || !c) return;
      const tapado = innerHeight - (vv.offsetTop + vv.height);
      v.style.paddingBottom = tapado > 80 ? `${tapado}px` : "";
      c.style.maxHeight = tapado > 80 ? `${vv.height - 8}px` : "";
    };
    vv?.addEventListener("resize", ajustar);
    vv?.addEventListener("scroll", ajustar);

    return () => {
      removeEventListener("keydown", tecla);
      v?.removeEventListener("touchstart", alTocar);
      v?.removeEventListener("touchmove", alMover);
      vv?.removeEventListener("resize", ajustar);
      vv?.removeEventListener("scroll", ajustar);
      document.body.classList.remove("con-popup");
      if (tactil) {
        Object.assign(s, { position: "", top: "", left: "", right: "", width: "" });
        // «instant»: con el scroll suave se vería la página deslizarse hasta su sitio
        scrollTo({ top: guardado, behavior: "instant" });
      }
    };
  }, [abierto]);

  if (!abierto) return null;
  return (
    <div className="velo-pop" ref={velo} onClick={(e) => e.target === e.currentTarget && onCerrar()}>
      <div className={ancho ? "pop ancho" : "pop"} ref={caja} role="dialog" aria-modal="true" aria-labelledby={etiquetadoPor}>
        <button type="button" className="pop-cerrar" aria-label="Cerrar" onClick={onCerrar}>
          ✕
        </button>
        {children}
      </div>
    </div>
  );
}

// Mismo componente con el nombre del plan (§4.5): en móvil ya se ve como hoja inferior (popup.css)
export const HojaMovil = Modal;
