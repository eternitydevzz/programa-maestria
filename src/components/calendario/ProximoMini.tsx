"use client";
// Próximo directo en pequeño para la Comunidad: el de la tabla directos (sin el enlace de la sala), en la hora del
// navegador, con «Ver calendario» (se entra a la sala desde allí).
import Link from "next/link";
import { Icon } from "@/components/Icon";
import type { DirectoProximo } from "@/lib/datos/directos";
import { enZona, ventana } from "@/lib/directos/horario";
import { useAhora, useZona } from "./reloj";

export function ProximoMini({ directo }: { directo: DirectoProximo | null }) {
  const ahora = useAhora();
  const zona = useZona();
  if (!directo) {
    return (
      <>
        <strong>Todavía no hay directos programados</strong>
        <small>Lunes, miércoles y viernes a las 7 PM de Nueva York.</small>
      </>
    );
  }
  if (!ahora || !zona) return <small>Cargando…</small>;
  const z = enZona(directo.inicio, zona);
  const enVivo = ventana(directo.inicio, directo.duracion_min, ahora.getTime()) === "abierta" && ahora >= new Date(directo.inicio);
  return (
    <>
      <small>
        <i className="punto-vivo" />
        {enVivo ? "En vivo ahora" : `${z.dia} · ${z.hora} en tu hora`}
      </small>
      <strong>{directo.titulo}</strong>
      <Link href="/calendario" className="btn-sec">
        <Icon nombre="calendario" /> Ver calendario
      </Link>
    </>
  );
}
