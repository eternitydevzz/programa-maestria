import type { Metadata } from "next";
import { Suspense } from "react";
import { Modulos } from "@/components/classroom/Modulos";
import { exigirSesion } from "@/lib/dal";
import { leerClassroom } from "@/lib/datos/programa";

export const metadata: Metadata = { title: "Classroom" };

async function Contenido() {
  const yo = await exigirSesion("/classroom");
  const modulos = await leerClassroom(yo);
  const hoy = new Date().toLocaleDateString("en-CA", { timeZone: yo.zona_horaria });
  return <Modulos modulos={modulos} club={yo.plan === "membresia"} hoy={hoy} />;
}

export default function Classroom() {
  return (
    <Suspense fallback={<p className="cargando">Cargando módulos…</p>}>
      <Contenido />
    </Suspense>
  );
}
