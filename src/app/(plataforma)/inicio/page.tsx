import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/Icon";
import { leerPrograma } from "@/lib/datos";
import { TOTAL_SEMANAS } from "@/lib/tipos";

export const metadata: Metadata = { title: "Inicio" };

async function Portada() {
  const { modulos } = await leerPrograma();
  const primero = modulos[0];

  return (
    <section className="cl-portada glass aparece">
      <div>
        <span className="mono">
          Programa · {TOTAL_SEMANAS} semanas · {modulos.length} módulos
        </span>
        <h2>
          Sistema Maestr<span className="azul">IA</span> 2X
        </h2>
        <p>Cada semana se desbloquea un módulo nuevo. Cada clase termina con un activo que te llevas y un entregable para el equipo.</p>
      </div>
      <div className="cl-acciones">
        {primero && (
          <Link href={`/classroom/${primero.slug}`} className="btn">
            Continuar: {primero.codigo} <Icon nombre="derecha" />
          </Link>
        )}
        <Link href="/maestro" className="btn-sec">
          <Icon nombre="maestro" /> ¿Qué me toca hoy?
        </Link>
      </div>
    </section>
  );
}

export default function Inicio() {
  return (
    <Suspense fallback={<p className="cargando">Cargando…</p>}>
      <Portada />
    </Suspense>
  );
}
