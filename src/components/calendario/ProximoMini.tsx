"use client";
// Próximo directo en pequeño para el lateral de Comunidad (sigue con los directos de la demo, como la Comunidad: fase futura).
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Icon } from "@/components/Icon";
import { DIRECTOS, HORA_DIRECTO, type Directo } from "@/lib/demo";

const DURACION_MIN = 60;
const directoDel = (fecha: Date): Directo | undefined => DIRECTOS.find((d) => d.dia === fecha.getDay());

function inicioDirecto(fecha: Date): Date {
  const f = new Date(fecha);
  f.setHours(HORA_DIRECTO, 0, 0, 0);
  return f;
}

// Próxima sesión (o la que está en vivo ahora mismo)
function proximo(ahora: Date): { fecha: Date; directo: Directo; enVivo: boolean } {
  for (let d = 0; d < 8; d++) {
    const dia = new Date(ahora);
    dia.setDate(ahora.getDate() + d);
    const directo = directoDel(dia);
    if (!directo) continue;
    const inicio = inicioDirecto(dia);
    const fin = inicio.getTime() + DURACION_MIN * 60_000;
    if (ahora.getTime() < fin) return { fecha: inicio, directo, enVivo: ahora >= inicio };
  }
  throw new Error("Sin directos configurados");
}

// Reloj del navegador: null en el servidor, luego se actualiza cada segundo.
// La instantánea se guarda por segundo para que React reciba siempre el mismo objeto entre avisos.
let reloj: { segundo: number; fecha: Date } = { segundo: -1, fecha: new Date(0) };
function leerReloj(): Date {
  const segundo = Math.floor(Date.now() / 1000);
  if (segundo !== reloj.segundo) reloj = { segundo, fecha: new Date(segundo * 1000) };
  return reloj.fecha;
}
function suscribirReloj(aviso: () => void) {
  const id = setInterval(aviso, 1000);
  return () => clearInterval(id);
}
const useAhora = (): Date | null => useSyncExternalStore(suscribirReloj, leerReloj, () => null);

const fechaLarga = (f: Date) => f.toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" });

// Versión pequeña para el lateral de la comunidad
export function ProximoMini() {
  const ahora = useAhora();
  if (!ahora) return <small>Cargando…</small>;
  const p = proximo(ahora);
  return (
    <>
      <small>
        <i className="punto-vivo" />
        {p.enVivo ? "En vivo ahora" : `${fechaLarga(p.fecha)} · 7:00 PM`}
      </small>
      <strong>{p.directo.titulo}</strong>
      <Link href="/calendario" className="btn-sec">
        <Icon nombre="calendario" /> Ver calendario
      </Link>
    </>
  );
}
