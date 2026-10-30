"use client";
// Índice fijo al lado de la lectura (solo en pantallas anchas, clase.css). Marca el bloque que se está leyendo:
// el último cuyo principio ya pasó bajo la cabecera; al llegar al final de la página, el último bloque.
import { useEffect, useState } from "react";
import type { Atajo } from "./IrDirectoA";

const CABECERA = 120; // px: cabecera fija + margen

export function IndiceFijo({ atajos }: { atajos: Atajo[] }) {
  const [activo, setActivo] = useState<string | null>(null);
  useEffect(() => {
    // Solo los bloques de la página visible (Next puede dejar la clase anterior escondida)
    const bloques = atajos.map((a) => document.getElementById(a.id)).filter((el): el is HTMLElement => !!el && el.offsetParent !== null);
    const calcular = () => {
      const alFinal = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      const pasados = bloques.filter((el) => el.getBoundingClientRect().top <= CABECERA);
      setActivo(alFinal ? (bloques.at(-1)?.id ?? null) : (pasados.at(-1)?.id ?? null));
    };
    calcular();
    addEventListener("scroll", calcular, { passive: true });
    return () => removeEventListener("scroll", calcular);
  }, [atajos]);
  return (
    <nav className="indice" aria-label="Índice de la clase">
      {atajos.map((a) => (
        <a key={a.id} href={`#${a.id}`} className={activo === a.id ? "activo" : undefined} aria-current={activo === a.id ? "location" : undefined}>
          {a.etq}
        </a>
      ))}
    </nav>
  );
}
