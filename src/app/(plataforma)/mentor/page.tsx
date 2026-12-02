import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { Chat } from "@/components/oleada4/Chat";
import { exigirSesion } from "@/lib/dal";
import { leerChat, leerMentores, noLeidosAlumno } from "@/lib/datos/oleada4";
import { accesoSeccion } from "@/lib/datos/secciones";

export const metadata: Metadata = { title: "Contacta con tu mentor" };
type Props = { searchParams: Promise<{ m?: string }> };

// Contacta con tu mentor (mejora 14): solo programa completo; el alumno elige mentor (los «Próximamente», bloqueados)
async function Contenido({ searchParams }: Props) {
  const yo = await exigirSesion("/mentor");
  if ((await accesoSeccion(yo, "mentor")) === "candado") return <SoloCompleto {...CANDADOS.mentor} />;
  const [mentores, noLeidos] = await Promise.all([leerMentores(), noLeidosAlumno(yo.id)]);
  const q = (await searchParams).m;
  const elegido = mentores.find((m) => m.activo && m.id === q) ?? mentores.find((m) => m.activo) ?? null;
  return (
    <div className="o4">
      <div className="o4-cab solido">
        <div><span className="mono">Contacta con tu mentor</span><h1>Pregúntale a tu mentor</h1>
          <p>Elige a quién escribes. Te responde aquí y te avisamos en la campana. No es un chat en directo: entra o recarga para ver las respuestas.</p></div>
      </div>
      <nav className="o4-mentores" aria-label="Mentores">
        {mentores.map((m) => m.activo
          ? <Link key={m.id} href={`/mentor?m=${m.id}`} className="o4-mentor" aria-current={elegido?.id === m.id ? "page" : undefined}>{m.nombre}{!!noLeidos[m.id] && <span className="n" aria-label={`${noLeidos[m.id]} sin leer`}>{noLeidos[m.id]}</span>}</Link>
          : <span key={m.id} className="o4-mentor bloq">🔒 {m.nombre}</span>)}
      </nav>
      {elegido ? <Chat key={elegido.id} mensajes={await leerChat(yo.id, elegido.id)} mentorId={elegido.id} alumnoId={yo.id} soyAlumno nombreOtro={elegido.nombre} />
        : <p className="o4-vacio">Todavía no hay mentores disponibles.</p>}
    </div>
  );
}

export default function PaginaMentor({ searchParams }: Props) {
  return <Suspense fallback={<p className="cargando">Cargando…</p>}><Contenido searchParams={searchParams} /></Suspense>;
}
