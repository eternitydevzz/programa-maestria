import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FotoPerfil } from "@/components/perfil/FotoPerfil";
import { AvisosEmail, MisDatos } from "@/components/perfil/MisDatos";
import { GestionarPago } from "@/components/planes/GestionarPago";
import { exigirSesion } from "@/lib/dal";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Perfil" };

const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "America/New_York" });

// Foto (Fase 2, §16): el bucket es privado; se enseña con una URL firmada de 1 hora
async function Foto() {
  const yo = await exigirSesion("/perfil");
  // Solo su carpeta: foto_url lo puede escribir el alumno, así no puede apuntar a la foto de otro
  const propia = yo.foto_url?.startsWith(`${yo.id}/`) ? yo.foto_url : null;
  const { data } = propia ? await clienteAdmin().storage.from("fotos-perfil").createSignedUrl(propia, 3600) : { data: null };
  const iniciales = yo.nombre.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <section className="panel-alta glass">
      <span className="mono">Tu foto</span>
      <FotoPerfil url={data?.signedUrl ?? null} iniciales={iniciales} />
    </section>
  );
}

// Fase 1B: «Mi plan» con el portal de Stripe. El resto del Perfil (Mago/Maga, GitHub, certificados…) llega en la Fase 8.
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

// Fase 5: avisos por email y «Mis datos» (§16)
async function DatosYAvisos() {
  const yo = await exigirSesion("/perfil");
  const supabase = await clienteServidor();
  const [{ data: p }, { data: b }] = await Promise.all([
    supabase.from("perfiles").select("avisos_email").eq("id", yo.id).maybeSingle(),
    supabase.from("borrados_pedidos").select("pedido_en").eq("alumno_id", yo.id).eq("estado", "pendiente").maybeSingle(),
  ]);
  return (
    <>
      <AvisosEmail activo={p?.avisos_email ?? true} />
      {yo.rol === "alumno" && <MisDatos pedido={b ? fecha(b.pedido_en as string) : null} />}
    </>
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
        <Foto />
        <MiPlan />
        <DatosYAvisos />
      </Suspense>
    </>
  );
}
