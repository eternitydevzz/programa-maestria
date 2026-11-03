import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { GestionarPago } from "@/components/planes/GestionarPago";
import { exigirSesion, tieneAcceso } from "@/lib/dal";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Acceso pausado" };

// Pausado o vencido (§7.1, maquetas/pausado.html): página aparte, sin menú (L5, Cristian 31 oct). Entra, pero solo ve
// esto (el contenido además lo corta RLS). Con el motivo y el botón que le sirve: si Stripe sigue reintentando,
// «Gestionar pago» (cambia la tarjeta y vuelve a entrar al momento); si la suscripción ya se canceló o terminó el
// completo, «Ver los planes». Con acceso, de vuelta a /inicio.
async function Tarjeta() {
  const yo = await exigirSesion("/pausado");
  if (tieneAcceso(yo)) redirect("/inicio");
  const supabase = await clienteServidor();
  const { data: s } = await supabase.from("suscripciones").select("estado, impago_desde").eq("alumno_id", yo.id).order("creado_en", { ascending: false }).limit(1).maybeSingle();
  const fin = yo.acceso_hasta && new Date(yo.acceso_hasta) <= new Date() ? new Date(yo.acceso_hasta).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "America/New_York" }) : null;
  const reintentando = s?.estado === "past_due" || s?.estado === "unpaid";
  const motivo = reintentando
    ? "Tu último pago no se pudo cobrar. Actualiza tu tarjeta y vuelves a entrar al momento."
    : s?.impago_desde
      ? "Tu suscripción se canceló porque no se pudo cobrar el pago. Elige un plan para volver."
      : fin
        ? `Tu programa terminó el ${fin}. Puedes renovarlo o pasar al Club.`
        : "Tu acceso está en pausa. Escríbenos y lo revisamos.";
  return (
    <div className="caja pd-lienzo aparece">
      {/* Estilo D (Cristian, 3 nov): la misma tarjeta azul noche que el acceso */}
      <div className="pd-aurora" aria-hidden="true"><i /><i /><i /></div><div className="pd-rejilla" aria-hidden="true" />
      <span className="pausa" aria-hidden="true">⏸</span>
      <h1>Tu acceso está pausado</h1>
      <p>{motivo}</p>
      <div className="guardado">✓ Tu progreso está guardado.</div>
      {reintentando && <GestionarPago principal />}
      <Link href="/planes" className={reintentando ? "btn-sec" : "btn"}>
        Ver los planes
      </Link>
    </div>
  );
}

export default function PaginaPausado() {
  return (
    <main className="publica">
      <div className="fondo" />
      <div className="bandera" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/marca/bandera.png" alt="" />
      </div>
      <div className="logo-pub">
        <span className="placa">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marca/logo.png" alt="" />
        </span>
        <span>Código Maestr<b>IA</b></span>
      </div>
      <section className="pausado">
        <Suspense fallback={null}>
          <Tarjeta />
        </Suspense>
      </section>
    </main>
  );
}
