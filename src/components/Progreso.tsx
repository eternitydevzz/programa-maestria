"use client";
// Progreso del alumno guardado en el navegador (demo: no hay base de datos).
import { useSyncExternalStore } from "react";

const CLAVE = "cm-completadas";
const EVENTO = "cm-progreso";
const VACIO: string[] = [];
let cache: { texto: string | null; lista: string[] } = { texto: null, lista: VACIO };

function leer(): string[] {
  try {
    const texto = localStorage.getItem(CLAVE);
    if (texto !== cache.texto) cache = { texto, lista: texto ? (JSON.parse(texto) as string[]) : VACIO };
    return cache.lista;
  } catch {
    return VACIO;
  }
}

function suscribir(aviso: () => void) {
  window.addEventListener(EVENTO, aviso);
  window.addEventListener("storage", aviso);
  return () => {
    window.removeEventListener(EVENTO, aviso);
    window.removeEventListener("storage", aviso);
  };
}

export function useCompletadas() {
  return useSyncExternalStore(suscribir, leer, () => VACIO);
}

export function alternarCompletada(id: string) {
  const actual = leer();
  const nueva = actual.includes(id) ? actual.filter((x) => x !== id) : [...actual, id];
  try {
    localStorage.setItem(CLAVE, JSON.stringify(nueva));
  } catch {
    // Sin almacenamiento (modo privado): el progreso no se guarda, la página sigue funcionando
  }
  window.dispatchEvent(new Event(EVENTO));
}

export function AvanceTarjeta({ total, semana, semanas }: { total: number; semana: number; semanas: number }) {
  const completadas = useCompletadas();
  const pct = total ? Math.round((completadas.length / total) * 100) : 0;
  return (
    <div className="avance glass">
      <span className="mono">Tu avance</span>
      <strong>
        Semana {semana} <small>de {semanas}</small>
      </strong>
      <div className="barra">
        <div style={{ width: `${Math.max(pct, 2)}%` }} />
      </div>
      <p>
        {completadas.length} de {total} clases completadas
      </p>
    </div>
  );
}

export function porcentaje(completadas: string[], slug: string, total: number) {
  if (!total) return 0;
  const hechas = completadas.filter((id) => id.startsWith(`${slug}/`)).length;
  return Math.round((hechas / total) * 100);
}
