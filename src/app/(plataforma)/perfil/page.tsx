import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ColeccionCertificados } from "@/components/niveles/ColeccionCertificados";
import { DatosPerfil } from "@/components/niveles/DatosPerfil";
import { FotoPerfil } from "@/components/perfil/FotoPerfil";
import { AvisosEmail, MisDatos } from "@/components/perfil/MisDatos";
import { GestionarPago } from "@/components/planes/GestionarPago";
import { exigirSesion, type Perfil } from "@/lib/dal";
import { leerMisNiveles } from "@/lib/datos/niveles";
import { fechaLarga } from "@/lib/niveles/niveles";
import { GithubUsuario } from "@/components/sistemas/GithubUsuario";
import { urlFoto } from "@/lib/foto-perfil";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Perfil" };

const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "America/New_York" });

// Pantalla 12 (§7.12 y §7.15, maquetas/perfil.html). Fase 8 (C1): tus datos, Mago/Maga, contraseña, nivel y
// certificados («Cerrar sesión» ya está en la cabecera). Se conservan la foto (Fase 2), «Mi plan» (Fase 1B), los avisos y «Mis datos» (Fase 5, B2).


const ESTADO: Record<Perfil["estado"], { texto: string; clase: string }> = {
  activo: { texto: "Activo", clase: "verde" },
  aviso_impago: { texto: "Pago pendiente", clase: "rojo" },
  cancela_al_final: { texto: "Cancela al final", clase: "naranja" },
  pausado: { texto: "Pausado", clase: "rojo" },
  baja: { texto: "De baja", clase: "rojo" },
};

// Fase 1B: «Mi plan» con el portal de Stripe
async function MiPlan({ yo }: { yo: Perfil }) {
  const supabase = await clienteServidor();
  const { data: s } = await supabase.from("suscripciones").select("opcion, periodo, cuotas_total, cuotas_pagadas, fin_periodo, estado")
    .eq("alumno_id", yo.id).order("creado_en", { ascending: false }).limit(1).maybeSingle();
  const club = yo.plan === "membresia";
  const estado = ESTADO[yo.estado];
  return (
    <section className="t glass" id="plan">
      <span className="mono">Mi plan</span>
      <div className="datos-plan">
        <h3>{club ? "Club Código Maestria" : yo.plan === "completo" ? "Programa completo" : "Equipo"}</h3>
        {yo.estado === "cancela_al_final" && yo.acceso_hasta && <div><span>Acceso hasta</span><b>{fecha(yo.acceso_hasta)}</b></div>}
        {!club && yo.acceso_hasta && yo.estado !== "cancela_al_final" && <div><span>Tu acceso termina</span><b>{fecha(yo.acceso_hasta)}</b></div>}
        {s?.periodo === "plazos" && <div><span>Cuotas pagadas</span><b>{s.cuotas_pagadas} de {s.cuotas_total}</b></div>}
        {club && s?.fin_periodo && yo.estado === "activo" && <div><span>Próximo cobro</span><b>{fecha(s.fin_periodo)}</b></div>}
        <div><span>Estado</span><span className={`tipo ${estado.clase}`}>{estado.texto}</span></div>
      </div>
      <div className="fila-botones">
        <GestionarPago />
        {club && <Link href="/planes#pagar" className="btn">Pasar al programa completo →</Link>}
      </div>
      <p className="tenue">«Gestionar pago» abre el portal de Stripe: tarjeta, facturas, cambiar a anual o cancelar.</p>
    </section>
  );
}

async function Contenido() {
  const yo = await exigirSesion("/perfil");
  const alumno = yo.rol === "alumno";
  const supabase = await clienteServidor();
  const [foto, { data: p }, { data: b }, niveles] = await Promise.all([
    urlFoto(yo),
    supabase.from("perfiles").select("whatsapp, avisos_email, github_usuario, github_estado").eq("id", yo.id).maybeSingle(),
    supabase.from("borrados_pedidos").select("pedido_en").eq("alumno_id", yo.id).eq("estado", "pendiente").maybeSingle(),
    alumno ? leerMisNiveles(yo) : Promise.resolve(null),
  ]);
  const iniciales = yo.nombre.split(" ").map((x) => x[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="perfil">
      <DatosPerfil
        foto={<FotoPerfil url={foto} iniciales={iniciales} />}
        nombre={yo.nombre}
        email={yo.email}
        whatsapp={p?.whatsapp ?? null}
        tratamiento={yo.tratamiento}
        alta={fechaLarga(yo.fecha_alta, yo.zona_horaria)}
        alumno={alumno}
      />
      <div className="col">
        <MiPlan yo={yo} />
        <AvisosEmail activo={p?.avisos_email ?? true} />
        {/* Usuario de GitHub (maqueta perfil.html, solo el completo: los repos de los Sistemas) */}
        {alumno && yo.plan === "completo" && <GithubUsuario usuario={(p?.github_usuario as string | null) ?? null} estado={(p?.github_estado as string) ?? "sin_pedir"} />}
      </div>
      {niveles && <ColeccionCertificados yo={yo} datos={niveles} />}
      {alumno && <div className="ancho"><MisDatos pedido={b ? fecha(b.pedido_en as string) : null} /></div>}
    </div>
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
        <Contenido />
      </Suspense>
    </>
  );
}
