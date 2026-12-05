import type { Metadata } from "next";
import { PortadaD } from "@/components/ui/PortadaD";
import { Suspense } from "react";
import { Alumnos } from "@/components/panel/Alumnos";
import { BotonesAlta } from "@/components/panel/BotonesAlta";
import { FichaAlumno } from "@/components/panel/FichaAlumno";
import { EmitirCertificadoPanel } from "@/components/niveles/PanelNiveles";
import { exigirRol } from "@/lib/dal";
import { leerAlumnos, leerFicha } from "@/lib/datos/panel";
import { esquemaFiltro } from "@/lib/panel/filtros";

export const metadata: Metadata = { title: "Alumnos" };

type Props = { searchParams: Promise<{ filtro?: string; id?: string }> };

// Admin y revisor (el revisor, solo lectura: Cristian, 31 oct). El editor no ve datos personales (decisión 59)
async function Contenido({ searchParams }: Props) {
  const yo = await exigirRol("admin", "revisor");
  const q = await searchParams;
  const filas = await leerAlumnos();
  const elegido = filas.find((f) => f.id === q.id) ?? null;
  const ficha = elegido ? await leerFicha(elegido) : null;
  const esAdmin = yo.rol === "admin";
  const filtro = esquemaFiltro.parse(q.filtro);
  return (
    <Alumnos
      filas={filas}
      filtro={filtro}
      abierto={elegido?.id ?? null}
      esAdmin={esAdmin}
      acciones={esAdmin ? <BotonesAlta /> : null}
      ficha={ficha ? <FichaAlumno key={ficha.alumno.id} f={ficha} esAdmin={esAdmin} cerrar={`/admin/alumnos?filtro=${filtro}`} certificados={esAdmin ? <Suspense fallback={null}><EmitirCertificadoPanel alumno={ficha.alumno.id} /></Suspense> : null} /> : null}
    />
  );
}

export default function PaginaAlumnos({ searchParams }: Props) {
  return (
    <>
      <PortadaD etiqueta="Panel" titulo="Alumnos" texto="Busca a un alumno y ábrelo para ver su avance, sus pagos y cambiar su acceso." />
      <Suspense fallback={<p className="cargando">Cargando alumnos…</p>}>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </>
  );
}
