// Partes de la página de clase que comparten /classroom/[modulo]/[clase] y la vista previa del panel.
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { CandadoPlan } from "@/components/planes/PopupSubirPlan";
import type { ModuloTarjeta } from "@/lib/datos/programa";

export function CabeceraClase({ m, num, total }: { m: ModuloTarjeta; num: string; total: number }) {
  return (
    <section className="cabeza aparece">
      {m.portada && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={m.portada} alt="" />
      )}
      <Link href="/classroom">
        <Icon nombre="izquierda" /> Volver al Classroom
      </Link>
      <span className="mono">{[m.codigo, m.fase === null ? null : `Fase ${m.fase}`, `Clase ${num} de ${total}`].filter(Boolean).join(" · ")}</span>
      <h1>{m.titulo}</h1>
    </section>
  );
}

export function ClaseCerrada({ motivo, abre }: { motivo: "plan" | "tiempo"; abre?: string }) {
  const fecha = abre ? new Date(`${abre}T00:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "long" }) : "";
  return (
    <section className="clase-cerrada glass aparece">
      <span className="cand-gr">
        <Icon nombre="candado" />
      </span>
      <h2>{motivo === "plan" ? "Esta clase está en el programa completo" : `Esta clase se abre el ${fecha}`}</h2>
      <p>{motivo === "plan" ? "Tu progreso se mantiene si pasas al programa completo." : "Cada semana se abre un módulo nuevo. Mientras tanto, sigue con lo que ya tienes abierto."}</p>
      {motivo === "plan" ? (
        <CandadoPlan que="Esta clase" className="btn">Ver el programa completo</CandadoPlan>
      ) : (
        <Link href="/classroom" className="btn">Volver al Classroom</Link>
      )}
    </section>
  );
}
