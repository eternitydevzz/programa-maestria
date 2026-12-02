import type { Metadata } from "next";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { accesoSeccion, esEquipo, leerSecciones } from "@/lib/datos/secciones";
import { accesoA } from "@/lib/secciones/secciones";
import { clienteAdmin } from "@/lib/supabase/admin";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CabeceraClase, ClaseCerrada } from "@/components/clase/PartesClase";
import { ExamenDelModulo } from "@/components/clase/ExamenDelModulo";
import { examenDelModulo } from "@/lib/datos/examenes";
import { AdminClase, type EntregableClase } from "@/components/clase/AdminClase";
import { VistaClase } from "@/components/clase/VistaClase";
import { Entregable } from "@/components/entregables/Entregable";
import { exigirSesion, type Perfil } from "@/lib/dal";
import { idDeClase, leerClaseCompleta, leerModulo, vistaDe } from "@/lib/datos/programa";

import { leerArbol } from "@/lib/datos/contenido";
import { clienteServidor } from "@/lib/supabase/servidor";

type Params = Promise<{ modulo: string; clase: string }>;

// Editor y admin editan desde la propia clase (Cristian, 2 nov): el árbol de su módulo para el editor del panel y, al
// admin (RLS: revisor y admin leen), los entregables que han enviado los alumnos en esta clase.
async function datosEquipo(moduloId: string, claseId: string, admin: boolean) {
  const [arbol, entregables] = await Promise.all([
    leerArbol().then((a) => a.filter((x) => x.id === moduloId)),
    admin ? leerEntregables(claseId) : Promise.resolve(null),
  ]);
  return { arbol, entregables };
}

async function leerEntregables(claseId: string): Promise<EntregableClase[]> {
  const supabase = await clienteServidor();
  const { data } = await supabase.from("entregables").select("id, alumno_id, estado, creado_en").eq("clase_id", claseId).order("creado_en", { ascending: false }).limit(200);
  const filas = data ?? [];
  const ids = [...new Set(filas.map((e) => e.alumno_id as string))];
  const { data: perfiles } = ids.length ? await supabase.from("perfiles").select("id, nombre").in("id", ids) : { data: [] };
  const nombre = new Map((perfiles ?? []).map((p) => [p.id as string, p.nombre as string]));
  return filas.map((e) => ({ id: e.id as string, alumno: nombre.get(e.alumno_id as string) ?? "Alumno", estado: e.estado as string, fecha: e.creado_en as string }));
}

// Las preguntas de esta clase con respuesta guardada (Maestro sin IA; Cristian, 3 nov), si el alumno ve Maestro. La
// tabla solo la lee el equipo (RLS): aquí solo salen los textos de las preguntas publicadas, con la clave del servidor.
async function preguntasMaestro(yo: Perfil, claseId: string): Promise<string[]> {
  if (accesoA((await leerSecciones()).maestro, yo.plan, esEquipo(yo)) !== "ve") return [];
  const { data } = await clienteAdmin().from("respuestas_guardadas").select("pregunta").eq("clase_id", claseId).eq("estado", "publicada")
    .order("usos", { ascending: false }).limit(3);
  return (data ?? []).map((r) => r.pregunta as string);
}

export const metadata: Metadata = { title: "Clase" };

async function Contenido({ params }: { params: Params }) {
  const { modulo, clase } = await params;
  const yo = await exigirSesion(`/classroom/${modulo}/${clase}`);
  if ((await accesoSeccion(yo, "classroom")) === "candado") return <SoloCompleto {...CANDADOS.classroom} />;
  // El contenido se pide a la vez que el módulo (no después): si la clase está cerrada, RLS no lo da y aquí se descarta
  const contenido = idDeClase(yo, modulo, clase).then((id) => (id ? leerClaseCompleta(yo, id) : null));
  contenido.catch(() => undefined); // si la clase está cerrada o no existe no se espera: que su fallo no quede sin atender
  const [datos, v] = await Promise.all([leerModulo(yo, modulo), vistaDe(yo)]);
  if (!datos) notFound();
  const actual = datos.clases.find((c) => c.num === clase);
  if (!actual) notFound();
  const m = datos.modulo;

  const cabecera = (extra?: { duracion: number | null; activo: string | null }) => (
    <CabeceraClase m={m} num={actual.num} total={datos.clases.length} titulo={actual.titulo} grupo={actual.grupo} {...extra} />
  );

  // Clase cerrada: su contenido no se enseña (y RLS tampoco lo da)
  if (actual.candado) {
    return (
      <>
        {cabecera()}
        <ClaseCerrada motivo={actual.candado.motivo} abre={actual.candado.motivo === "tiempo" ? actual.candado.abre : undefined}
          anterior={actual.candado.motivo === "examen" ? actual.candado.anterior : undefined} />
      </>
    );
  }
  const equipo = yo.rol === "editor" || yo.rol === "admin";
  const [todo, eq, preguntas, examen] = await Promise.all([contenido, equipo ? datosEquipo(m.id, actual.id, yo.rol === "admin") : null, preguntasMaestro(yo, actual.id), examenDelModulo(m.id)]);
  if (!todo) notFound();
  return (
    <>
      {eq && <AdminClase arbol={eq.arbol} claseId={actual.id} moduloSlug={m.slug} moduloId={m.id} entregables={eq.entregables} />}
      <VistaClase cabecera={cabecera({ duracion: todo.duracion, activo: todo.activo })} modulo={m} clases={datos.clases} actual={actual} club={v.plan === "membresia"} {...todo} equipo={equipo && !v.sim} preguntasMaestro={preguntas}
        entregable={<Suspense fallback={null}><Entregable claseId={actual.id} /></Suspense>}
        examen={examen ? <ExamenDelModulo examen={examen} /> : null} />
    </>
  );
}

export default function PaginaClase({ params }: { params: Params }) {
  return (
    <Suspense fallback={<p className="cargando">Cargando clase…</p>}>
      <Contenido params={params} />
    </Suspense>
  );
}
