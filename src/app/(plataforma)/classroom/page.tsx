import type { Metadata } from "next";
import { Suspense } from "react";
import { Modulos } from "@/components/classroom/Modulos";
import { exigirSesion } from "@/lib/dal";
import { leerArbol } from "@/lib/datos/contenido";
import { leerClassroom, vistaDe } from "@/lib/datos/programa";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { NivelResumen } from "@/components/classroom/SubirNivel";

export const metadata: Metadata = { title: "Classroom" };

// Su nivel (mi_nivel, como Inicio y el ranking) para la tarjeta y el popup «Subir de nivel»
async function leerNivel(): Promise<NivelResumen> {
  const { data } = await (await clienteServidor()).rpc("mi_nivel");
  const n = data as { nombre: string | null; puntos: number; siguiente: string | null; siguiente_puntos: number | null; faltan_puntos: number } | null;
  return n ? { nombre: n.nombre, puntos: n.puntos, siguiente: n.siguiente, siguientePuntos: n.siguiente_puntos, faltan: n.faltan_puntos } : null;
}

async function Contenido() {
  const yo = await exigirSesion("/classroom");
  // El plan y el día del alumno; si el equipo simula una semana, los simulados
  // Editor y admin editan desde aquí mismo (Cristian, 2 nov): les llega lo del panel (versión y si está visible)
  const equipo = yo.rol === "editor" || yo.rol === "admin";
  const [modulos, v, arbol, nivel] = await Promise.all([leerClassroom(yo), vistaDe(yo), equipo ? leerArbol() : null, yo.rol === "alumno" ? leerNivel() : null]);
  const edicion = arbol && {
    orden: arbol.map((m) => m.id),
    bonus: arbol.filter((m) => m.esBonus).map((m) => m.id),
    modulos: Object.fromEntries(arbol.map((m) => [m.id, { version: m.version, oculto: m.oculto, publicado: m.estado === "publicada" }])),
  };
  return <Modulos modulos={modulos} club={v.plan === "membresia"} hoy={v.hoy} edicion={edicion} nivel={nivel} />;
}

export default function Classroom() {
  return (
    <Suspense fallback={<p className="cargando">Cargando módulos…</p>}>
      <Contenido />
    </Suspense>
  );
}
