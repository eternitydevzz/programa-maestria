"use client";
// Progreso del alumno guardado en el navegador (demo: no hay base de datos).
import { useSyncExternalStore } from "react";

const VACIO: string[] = [];

// Lista de ids marcados guardada en localStorage, compartida entre componentes y pestañas
function listaGuardada(clave: string) {
  const evento = `${clave}:cambio`;
  let cache: { texto: string | null; lista: string[] } = { texto: null, lista: VACIO };

  const leer = (): string[] => {
    try {
      const texto = localStorage.getItem(clave);
      if (texto !== cache.texto) cache = { texto, lista: texto ? (JSON.parse(texto) as string[]) : VACIO };
      return cache.lista;
    } catch {
      return VACIO;
    }
  };
  const suscribir = (aviso: () => void) => {
    window.addEventListener(evento, aviso);
    window.addEventListener("storage", aviso);
    return () => {
      window.removeEventListener(evento, aviso);
      window.removeEventListener("storage", aviso);
    };
  };
  const alternar = (id: string) => {
    const actual = leer();
    const nueva = actual.includes(id) ? actual.filter((x) => x !== id) : [...actual, id];
    try {
      localStorage.setItem(clave, JSON.stringify(nueva));
    } catch {
      // Sin almacenamiento (modo privado): el progreso no se guarda, la página sigue funcionando
    }
    window.dispatchEvent(new Event(evento));
  };
  const useLista = () => useSyncExternalStore(suscribir, leer, () => VACIO);
  return { useLista, alternar };
}

// Clases completadas del Classroom
const clases = listaGuardada("cm-completadas");
export const useCompletadas = clases.useLista;
export const alternarCompletada = clases.alternar;

// Pasos marcados como hechos en las guías de los sistemas (ids "<slug>:<sección>:<paso>")
const guias = listaGuardada("cm-guias");
export const useHechos = guias.useLista;
export const alternarHecho = guias.alternar;

// Tarjeta «Tu avance» del menú (sin la semana, decisión 18): clases de su plan y próximo desbloqueo
export function AvanceTarjeta({ hechas, total, proximo }: { hechas: number; total: number; proximo: { codigo: string; titulo: string; dias: number } | null }) {
  const pct = total ? Math.round((hechas / total) * 100) : 0;
  return (
    <div className="avance glass">
      <span className="mono">Tu avance</span>
      <strong>
        {hechas} de {total} clases completadas
      </strong>
      <div className="barra">
        <div style={{ width: `${Math.max(pct, 2)}%` }} />
      </div>
      {proximo && (
        <p>
          Próximo desbloqueo: <b>{proximo.titulo}</b> · en {proximo.dias} {proximo.dias === 1 ? "día" : "días"}
        </p>
      )}
    </div>
  );
}

export function porcentaje(completadas: string[], slug: string, total: number) {
  if (!total) return 0;
  const hechas = completadas.filter((id) => id.startsWith(`${slug}/`)).length;
  return Math.round((hechas / total) * 100);
}
