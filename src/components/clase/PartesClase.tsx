// Partes de la página de clase que comparten /classroom/[modulo]/[clase] y la vista previa del panel.
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { CandadoPlan } from "@/components/planes/PopupSubirPlan";
import type { ModuloTarjeta } from "@/lib/datos/programa";

// Arriba, el título de la CLASE; debajo, en una sola línea, la ruta, la sección, la duración y el activo
// (maquetas/clase-v2.html, Cristian 2 nov). Antes iba el título del módulo en una franja oscura.
type Cabecera = { m: ModuloTarjeta; num: string; total: number; titulo: string; grupo?: string; duracion?: number | null; activo?: string | null };

export function CabeceraClase({ m, num, total, titulo, grupo, duracion, activo }: Cabecera) {
  return (
    <section className="titulo-clase aparece">
      <h1>{titulo}</h1>
      <nav className="ruta" aria-label="Estás en">
        <Link href="/classroom">Classroom</Link>
        <i aria-hidden="true">›</i>
        <span>{m.titulo}</span>
        <i aria-hidden="true">›</i>
        <b>Clase {num} de {String(total).padStart(2, "0")}</b>
        {(grupo || duracion || activo) && <span className="sep" aria-hidden="true" />}
        {grupo && <span className="tipo">{grupo}</span>}
        {!!duracion && <span className="tipo"><Icon nombre="play" /> {duracion} min</span>}
        {activo && <span className="tipo">Activo: {activo}</span>}
      </nav>
    </section>
  );
}

export function ClaseCerrada({ motivo, abre, anterior }: { motivo: "plan" | "tiempo" | "examen"; abre?: string; anterior?: string }) {
  const fecha = abre ? new Date(`${abre}T00:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "long" }) : "";
  // examen (27 nov): le toca por semana, pero falta aprobar el examen del módulo anterior
  const titulo = motivo === "plan" ? "Esta clase está en el programa completo"
    : motivo === "examen" ? `Aprueba el examen de «${anterior}» para abrirla` : `Esta clase se abre el ${fecha}`;
  const texto = motivo === "plan" ? "Tu progreso se mantiene si pasas al programa completo."
    : motivo === "examen" ? "Los módulos se abren uno detrás de otro: el examen está al final de la lista de clases del módulo anterior."
      : "Cada semana se abre un módulo nuevo. Mientras tanto, sigue con lo que ya tienes abierto.";
  return (
    <section className="clase-cerrada glass aparece">
      <span className="cand-gr">
        <Icon nombre="candado" />
      </span>
      <h2>{titulo}</h2>
      <p>{texto}</p>
      {motivo === "plan" ? (
        <CandadoPlan que="Esta clase" className="btn">Ver el programa completo</CandadoPlan>
      ) : (
        <Link href="/classroom" className="btn">Volver al Classroom</Link>
      )}
    </section>
  );
}
