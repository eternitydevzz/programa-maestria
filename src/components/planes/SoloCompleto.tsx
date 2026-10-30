// Página entera cerrada para el Club (Sistemas, Calendario): se decide en el servidor, así que por la URL
// directa tampoco se ve nada. Misma estética que la clase cerrada; el botón abre el popup de subir de plan.
import { Icon } from "@/components/Icon";
import { CandadoPlan } from "@/components/planes/PopupSubirPlan";

export function SoloCompleto({ que, titulo, texto }: { que: string; titulo: string; texto: string }) {
  return (
    <section className="clase-cerrada glass aparece">
      <span className="cand-gr">
        <Icon nombre="candado" />
      </span>
      <h2>{titulo}</h2>
      <p>{texto}</p>
      <CandadoPlan que={que} className="btn">Ver el programa completo</CandadoPlan>
    </section>
  );
}

export const CANDADO_SISTEMAS = {
  que: "Sistemas",
  titulo: "Los Sistemas están en el programa completo",
  texto: "Repos privados de GitHub con su guía paso a paso para instalarlos y venderlos. Tu progreso se mantiene si pasas al programa completo.",
};
