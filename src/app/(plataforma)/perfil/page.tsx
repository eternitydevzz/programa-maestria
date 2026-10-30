import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GestionarPago } from "@/components/planes/GestionarPago";
import { exigirSesion } from "@/lib/dal";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Perfil" };

const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "America/New_York" });

// Fase 1B: «Mi plan» con el portal de Stripe. El resto del Perfil (foto, Mago/Maga, certificados…) llega en la Fase 8.
async function MiPlan() {
  const yo = await exigirSesion("/perfil");
  const supabase = await clienteServidor();
  const { data: s } = await supabase.from("suscripciones").select("opcion, periodo, cuotas_total, cuotas_pagadas, fin_periodo, estado")
    .eq("alumno_id", yo.id).order("creado_en", { ascending: false }).limit(1).maybeSingle();
  const club = yo.plan === "membresia";
  return (
    <section className="panel-alta glass" id="plan">
      <span className="mono">Mi plan</span>
      <h3>{club ? "Club Código Maestria" : yo.plan === "completo" ? "Programa completo" : "Equipo"}</h3>
      {yo.estado === "cancela_al_final" && yo.acceso_hasta && <p>Cancela al final · acceso hasta el {fecha(yo.acceso_hasta)}</p>}
      {!club && yo.acceso_hasta && yo.estado !== "cancela_al_final" && <p>Tu acceso termina el {fecha(yo.acceso_hasta)}</p>}
      {s?.periodo === "plazos" && <p>Cuotas pagadas: {s.cuotas_pagadas} de {s.cuotas_total}</p>}
      {club && s?.fin_periodo && yo.estado === "activo" && <p>Próximo cobro: {fecha(s.fin_periodo)}</p>}
      <div className="fila-botones">
        <GestionarPago />
        {club && <Link href="/planes#pagar" className="btn">Pasar al programa completo</Link>}
      </div>
    </section>
  );
}

export default function Perfil() {
  return (
    <>
      <div className="titulo-sec primero">
        <div>
          <span className="mono">Perfil</span>
          <h2>Tu perfil</h2>
        </div>
      </div>
      <Suspense fallback={<p className="cargando">Cargando…</p>}>
        <MiPlan />
      </Suspense>
    </>
  );
}
