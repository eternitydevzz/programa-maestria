import type { Metadata } from "next";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { accesoSeccion } from "@/lib/datos/secciones";
import { Suspense } from "react";
import { Modulos } from "@/components/classroom/Modulos";
import { exigirSesion } from "@/lib/dal";
import { leerArbol } from "@/lib/datos/contenido";
import { leerClassroom, vistaDe } from "@/lib/datos/programa";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { NivelResumen } from "@/components/classroom/SubirNivel";
import { resumenNivel } from "@/lib/niveles/resumen";
import type { MiNivel, ReglasPuntos } from "@/lib/ranking";

export const metadata: Metadata = { title: "Classroom" };

// Su nivel (mi_nivel, como Inicio y el ranking) para la tarjeta y el popup «Subir de nivel»
// Por debajo de 300 puntos la base de datos no da nivel: se enseña «Curioso» / «Curiosa», el nivel de entrada
async function leerNivel(femenino: boolean): Promise<NivelResumen> {
  const { data } = await (await clienteServidor()).rpc("mi_nivel");
  return resumenNivel(data as MiNivel | null, femenino);
}

// Los puntos de cada acción (ajustes.puntos), para «Formas de ganar puntos» del popup
async function leerReglas(): Promise<ReglasPuntos> {
  const { data } = await (await clienteServidor()).rpc("reglas_puntos");
  return (data ?? {}) as ReglasPuntos;
}

async function Contenido() {
  const yo = await exigirSesion("/classroom");
  if ((await accesoSeccion(yo, "classroom")) === "candado") return <SoloCompleto {...CANDADOS.classroom} />;
  // El plan y el día del alumno; si el equipo simula una semana, los simulados
  // Editor y admin editan desde aquí mismo (Cristian, 2 nov): les llega lo del panel (versión y si está visible)
  const equipo = yo.rol === "editor" || yo.rol === "admin";
  const [modulos, v, arbol, nivel, reglas] = await Promise.all([leerClassroom(yo), vistaDe(yo), equipo ? leerArbol() : null, leerNivel(yo.tratamiento === "femenino")   /* también el equipo: se ve igual que un alumno (Cristian, 2 nov) */, leerReglas()]);
  const edicion = arbol && {
    orden: arbol.map((m) => m.id),
    bonus: arbol.filter((m) => m.esBonus).map((m) => m.id),
    modulos: Object.fromEntries(arbol.map((m) => [m.id, {
      version: m.version, oculto: m.oculto, publicado: m.estado === "publicada", proximamente: Boolean(m.proximamente),
      enMembresia: m.enMembresia, enCompleto: m.enCompleto, dripMembresia: m.dripMembresia, dripCompleto: m.dripCompleto, desbloqueoFecha: m.desbloqueoFecha,
    }])),
  };
  return <Modulos modulos={modulos} club={v.plan === "membresia"} hoy={v.hoy} edicion={edicion} nivel={nivel} reglas={reglas} />;
}

export default function Classroom() {
  return (
    <Suspense fallback={<p className="cargando">Cargando módulos…</p>}>
      <Contenido />
    </Suspense>
  );
}
