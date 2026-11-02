"use client";
// «Próximo directo» de «Esta semana» en Inicio (§7.3, maqueta inicio.html): título, cuenta atrás y la hora en la zona
// del navegador. Datos reales de la tabla directos (sin el enlace de la sala); se entra desde el Calendario.
import Link from "next/link";
import { useAhora, useZona } from "@/components/calendario/reloj";
import { faltan } from "@/lib/contenido/inicio";
import type { DirectoProximo } from "@/lib/datos/directos";
import { enZona, ventana } from "@/lib/directos/horario";

const ciudad = (zona: string) => zona.split("/").pop()?.replace(/_/g, " ") ?? zona;
const dos = (n: number) => String(n).padStart(2, "0");

// className: el estilo de la tarjeta (Inicio premium la pinta de cristal claro)
export function ProximoDirecto({ directo, className = "t t-oscura tarjeta" }: { directo: DirectoProximo | null; className?: string }) {
  const ahora = useAhora();
  const zona = useZona();
  if (!directo) {
    return (
      <Link className={className} href="/calendario">
        <span className="mono">Próximo directo</span>
        <h3>Todavía no hay directos programados</h3>
        <p>Lunes, miércoles y viernes a las 7 PM de Nueva York. Míralos en el Calendario →</p>
      </Link>
    );
  }
  const z = ahora && zona ? enZona(directo.inicio, zona) : null;
  const enVivo = ahora ? ventana(directo.inicio, directo.duracion_min, ahora.getTime()) === "abierta" && ahora >= new Date(directo.inicio) : false;
  const hoy = ahora && zona && z ? enZona(ahora.toISOString(), zona).clave === z.clave : false;
  const f = ahora ? faltan(new Date(directo.inicio), ahora) : null;
  return (
    <Link className={className} href="/calendario">
      <span className="mono"><span className="vivo" />{enVivo ? "En vivo ahora" : `Próximo directo${z ? ` · ${hoy ? `hoy, ${z.dia.split(",")[0]}` : z.dia}` : ""}`}</span>
      <h3>{directo.titulo}</h3>
      {!enVivo && (
        <div className="cuenta" aria-label="Cuenta atrás">
          <div><b>{f ? dos(f.dias) : "--"}</b><small>DÍAS</small></div>
          <div><b>{f ? dos(f.horas) : "--"}</b><small>HORAS</small></div>
          <div><b>{f ? dos(f.min) : "--"}</b><small>MIN</small></div>
        </div>
      )}
      <p>{z && zona ? `${z.hora} en tu hora (${ciudad(zona)})` : " "}</p>
    </Link>
  );
}
