import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PortadaD } from "@/components/ui/PortadaD";
import { Chat } from "@/components/oleada4/Chat";
import { Zona } from "@/components/Zona";
import { exigirRol } from "@/lib/dal";
import { leerBandejaMentor, leerChat, leerMentores } from "@/lib/datos/oleada4";

export const metadata: Metadata = { title: "Mis chats de mentor" };
type Props = { searchParams: Promise<{ alumno?: string }> };

// Bandeja del mentor (mejora 14): cada mentor ve solo sus chats (RLS soy_mentor)
async function Contenido({ searchParams }: Props) {
  const yo = await exigirRol("admin", "editor", "revisor");
  const mentor = (await leerMentores()).find((m) => m.perfil_id === yo.id);
  if (!mentor) return <p className="o4-vacio">No eres mentor: aquí solo ven sus chats Cristian y José.</p>;
  const chats = await leerBandejaMentor(mentor.id);
  const q = (await searchParams).alumno;
  const abierto = chats.find((c) => c.alumnoId === q) ?? null;
  return (
    <div className="o4">
      <section className="o4-tarjeta solido">
        <h2>Tus chats · {mentor.nombre}</h2>
        {!chats.length && <p className="o4-vacio">Todavía no te ha escrito nadie.</p>}
        <ul className="o4-lista">
          {chats.map((c) => (
            <li key={c.alumnoId}>
              <Link href={`/admin/mentor?alumno=${c.alumnoId}`} className="o4-fila">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c.foto ? <img className="o4-av" src={c.foto} alt="" width={40} height={40} /> : <span className="o4-av" aria-hidden="true">{c.nombre.slice(0, 1)}</span>}
                <span><b>{c.nombre}</b><small>{c.ultimo.slice(0, 90)}</small></span>
              </Link>
              {c.noLeidos > 0 && <span className="o4-etq mal">{c.noLeidos} sin leer</span>}
            </li>
          ))}
        </ul>
      </section>
      {abierto && <Chat key={abierto.alumnoId} mensajes={await leerChat(abierto.alumnoId, mentor.id)} mentorId={mentor.id} alumnoId={abierto.alumnoId} soyAlumno={false} nombreOtro={abierto.nombre} />}
    </div>
  );
}

export default function PaginaMentorEquipo({ searchParams }: Props) {
  return (
    <>
      <PortadaD etiqueta="Panel" titulo="Mentor" texto="Los mensajes que te escriben los alumnos. Responde desde aquí." />
      <Zona nombre="o4"><Suspense fallback={<p className="cargando">Cargando…</p>}><Contenido searchParams={searchParams} /></Suspense></Zona>
    </>
  );
}
