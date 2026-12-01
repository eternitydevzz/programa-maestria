// Página entera cerrada para el Club (Sistemas, Calendario): se decide en el servidor, así que por la URL
// directa tampoco se ve nada. Misma estética que la clase cerrada; el botón abre el popup de subir de plan.
import { Icon } from "@/components/Icon";
import { CandadoPlan } from "@/components/planes/PopupSubirPlan";
import type { Seccion } from "@/lib/secciones/secciones";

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

// Candado de cada sección del menú cuando el admin la deja solo para el completo (engranaje de secciones, 2 nov)
export const CANDADOS: Record<Seccion, { que: string; titulo: string; texto: string }> = {
  classroom: { que: "Classroom", titulo: "El Classroom está en el programa completo", texto: "Todos los módulos y sus clases. Tu progreso se mantiene si pasas al programa completo." },
  comunidad: { que: "Comunidad", titulo: "La Comunidad está en el programa completo", texto: "Habla con el resto de alumnos y con el equipo." },
  ranking: { que: "Ranking", titulo: "El Ranking está en el programa completo", texto: "Tus puntos, tu nivel y tu puesto frente al resto de alumnos." },
  calendario: { que: "Calendario", titulo: "Los directos están en el programa completo", texto: "Tres directos a la semana con el equipo, sesiones especiales y todas las grabaciones." },
  sistemas: CANDADO_SISTEMAS,
  notas: { que: "Mis notas", titulo: "Mis notas está en el programa completo", texto: "Todas tus notas de las clases en un solo sitio." },
  biblioteca: { que: "Biblioteca", titulo: "La Biblioteca está en el programa completo", texto: "Guías, prompts, skills y herramientas para trabajar con IA." },
  maestro: { que: "Maestro", titulo: "Maestro está en el programa completo", texto: "Tu tutor con IA, que conoce todas las clases del programa." },
  simulador: { que: "El Simulador de ventas", titulo: "El Simulador está en el programa completo", texto: "5 llamadas al día con dueños de negocio de EE. UU. simulados, y una evaluación en español después de cada una." },
  // Contrato C1 (1 dic): textos provisionales; Bolsa y Mentor salen con candado al Club por defecto (oleada 4)
  carreras: { que: "Carreras", titulo: "Carreras está en el programa completo", texto: "Tests contrarreloj para ganar puntos cada temporada." },
  tareas: { que: "Mis tareas", titulo: "Mis tareas está en el programa completo", texto: "Todo lo que te queda por hacer, en una sola lista." },
  bolsa: { que: "Bolsa de trabajo", titulo: "La Bolsa de trabajo está en el programa completo", texto: "Ofertas de proyectos reales: te postulas, haces cada fase y ganas puntos y estrellas." },
  canjear: { que: "Canjear puntos", titulo: "Canjear puntos está en el programa completo", texto: "Cambia tus puntos por sesiones VIP con un mentor y meses gratis de Claude o del Club." },
  buzon: { que: "Buzón de mejoras", titulo: "El Buzón de mejoras está en el programa completo", texto: "Propón mejoras para la academia y vota las de los demás." },
  mentor: { que: "Contacta con tu mentor", titulo: "Hablar con tu mentor está en el programa completo", texto: "Un chat privado con Cristian o José para resolver tus dudas." },
};
