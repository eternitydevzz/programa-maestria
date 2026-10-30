import type { Metadata } from "next";
import { Suspense } from "react";
import { Modulos } from "@/components/classroom/Modulos";
import { exigirSesion } from "@/lib/dal";
import { leerClassroom, vistaDe } from "@/lib/datos/programa";

export const metadata: Metadata = { title: "Classroom" };

async function Contenido() {
  const yo = await exigirSesion("/classroom");
  // El plan y el día del alumno; si el equipo simula una semana, los simulados
  const [modulos, v] = await Promise.all([leerClassroom(yo), vistaDe(yo)]);
  return <Modulos modulos={modulos} club={v.plan === "membresia"} hoy={v.hoy} />;
}

export default function Classroom() {
  return (
    <Suspense fallback={<p className="cargando">Cargando módulos…</p>}>
      <Contenido />
    </Suspense>
  );
}
