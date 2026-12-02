import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CabeceraClase, ClaseCerrada } from "@/components/clase/PartesClase";
import { VistaClase } from "@/components/clase/VistaClase";
import { Zona } from "@/components/Zona";
import { exigirRol } from "@/lib/dal";
import { catalogoDe } from "@/lib/datos/comun";
import { leerClaseCompleta, type ClaseLista, type ModuloTarjeta } from "@/lib/datos/programa";

export const metadata: Metadata = { title: "Vista previa" };

type Params = Promise<{ id: string }>;
type Busqueda = Promise<{ como?: string }>;

// Vista previa de una clase como alumno del Club o del completo (editor y admin). La página de la clase de verdad
// (VistaClase), con lo guardado: también en borrador. El drip no cuenta (el módulo se ve abierto); el plan sí:
// en el Club, una clase «solo programa completo» sale cerrada y la rúbrica no sale. Lo que se marque no se guarda.
async function Contenido({ params, searchParams }: { params: Params; searchParams: Busqueda }) {
  const yo = await exigirRol("editor", "admin");
  const [{ id }, { como }] = await Promise.all([params, searchParams]);
  const club = como !== "completo";
  const cat = await catalogoDe(yo);   // el equipo ve todo el catálogo
  const clase = cat.clases.find((c) => c.id === id);
  const mod = clase && cat.modulos.find((m) => m.id === clase.modulo_id);
  if (!clase || !mod) notFound();

  // Las clases que vería el alumno en la lista (publicadas) y esta, aunque esté en borrador
  const lista: ClaseLista[] = cat.clases.filter((c) => c.modulo_id === mod.id && (c.estado === "publicada" || c.id === id)).map((c) => ({
    id: c.id, num: c.num, titulo: c.titulo, tipo: c.tipo, soloCompleto: c.solo_completo, grupo: c.grupo, hecha: false,
    candado: club && c.solo_completo ? { motivo: "plan" } : null, borrador: false, duracion: c.duracion_min ?? null, // como la ve el alumno: el aviso de arriba ya dice si está en borrador
  }));
  const actual = lista.find((c) => c.id === id)!;
  const delPlan = lista.filter((c) => !(club && c.soloCompleto));
  const modulo: ModuloTarjeta = {
    id: mod.id, slug: mod.slug, codigo: mod.codigo, titulo: mod.titulo, fase: mod.fase, portada: mod.portada, orden: mod.orden,
    esBonus: mod.es_bonus, enlace: mod.enlace, proximamente: false, abierto: true, abre: null, clasesPlan: delPlan.length, clasesTotal: lista.length, hechas: 0, primeraClase: null, siguienteClase: null,
    borrador: false, desbloqueo: null, bloqueadoPor: null,
  };
  const avisos = [
    clase.estado !== "publicada" && "Esta clase está en borrador: los alumnos todavía no la ven.",
    mod.oculto && "El módulo está oculto: los alumnos no lo ven.",
    (club ? !mod.en_membresia : !mod.en_completo) && `El módulo no está en el ${club ? "Club" : "programa completo"}: este alumno no lo vería.`,
  ].filter(Boolean) as string[];

  const cabecera = <CabeceraClase m={modulo} num={actual.num} total={lista.length} titulo={actual.titulo} grupo={actual.grupo} />;
  return (
    <Zona nombre="clase">
      <p className="aviso-vista" role="note">
        <b>Vista previa como alumno del {club ? "Club" : "programa completo"}.</b> Lo que marques aquí no se guarda y el drip no cuenta.
        {avisos.map((a) => <span key={a}> {a}</span>)}
      </p>
      {actual.candado ? (
        <>{cabecera}<ClaseCerrada motivo="plan" /></>
      ) : (
        <VistaClase cabecera={cabecera} modulo={modulo} clases={lista} actual={actual} club={club} {...await leerClaseCompleta(yo, id)} pasos={[]} nota="" vistaPrevia />
      )}
    </Zona>
  );
}

export default function PaginaVistaPrevia({ params, searchParams }: { params: Params; searchParams: Busqueda }) {
  return (
    <Suspense fallback={<p className="cargando">Cargando la vista previa…</p>}>
      <Contenido params={params} searchParams={searchParams} />
    </Suspense>
  );
}
