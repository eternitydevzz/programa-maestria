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
import { SubirNivel } from "@/components/classroom/SubirNivel";
import { Insignia } from "@/components/niveles/Insignia";
import { PestanasPerfil } from "@/components/perfil/PestanasPerfil";
import { leerAvance } from "@/lib/datos/programa";
import { leerRanking } from "@/lib/datos/ranking";
import { resumenNivel } from "@/lib/niveles/resumen";
import { cifra } from "@/lib/ranking";
import type { ClaveNivel } from "@/lib/niveles/insignias";
import { urlFoto } from "@/lib/foto-perfil";
import { leerOnboarding } from "@/lib/datos/onboarding";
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
  const { firmado } = await leerOnboarding(yo);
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
      <p className="tenue">«Gestionar pago» abre el portal de Stripe: tarjeta, facturas o cancelar.</p>
      {firmado && (
        <div className="datos-plan" id="contrato">
          <div><span>Tu contrato</span><b>Firmado el {fecha(firmado.firmado_en)} ({firmado.programa === "vip" ? "VIP" : "Grupal"})</b></div>
          <a className="btn-sec" href={`/api/contratos/${firmado.id}/pdf`}>Descargar mi contrato</a>
        </div>
      )}
    </section>
  );
}

// Perfil D (boceto perfil-d.html, Cristian 2 nov): el pasaporte fijo a la izquierda (nivel, puesto, clases,
// certificados, plan y «Subir de nivel») y a la derecha las pestañas con las tarjetas de siempre, los sellos de nivel y
// tu historia (sale de datos que ya hay).
async function Contenido() {
  const yo = await exigirSesion("/perfil");
  const alumno = yo.rol === "alumno";
  const supabase = await clienteServidor();
  const [foto, { data: p }, { data: b }, niveles, rk, avance] = await Promise.all([
    urlFoto(yo),
    supabase.from("perfiles").select("whatsapp, avisos_email, github_usuario, github_estado").eq("id", yo.id).maybeSingle(),
    supabase.from("borrados_pedidos").select("pedido_en").eq("alumno_id", yo.id).eq("estado", "pendiente").maybeSingle(),
    alumno ? leerMisNiveles(yo) : Promise.resolve(null),
    alumno ? leerRanking("30d") : Promise.resolve(null),
    alumno ? leerAvance(yo) : Promise.resolve(null),
  ]);
  const iniciales = yo.nombre.split(" ").map((x) => x[0]).slice(0, 2).join("").toUpperCase();
  const femenino = yo.tratamiento === "femenino";
  const nivel = rk ? resumenNivel(rk.yo, femenino) : null;
  const puesto = rk?.filas.find((f) => f.soy_yo)?.puesto ?? null;
  const pct = nivel?.siguientePuntos ? Math.min(100, Math.round((nivel.puntos / nivel.siguientePuntos) * 100)) : 100;
  const estado = ESTADO[yo.estado];
  const plan = yo.plan === "membresia" ? "Club Código Maestria" : yo.plan === "completo" ? "Programa completo" : "Equipo";
  const paneles = [
    { id: "datos", titulo: "Mis datos", panel: <DatosPerfil foto={<FotoPerfil url={foto} iniciales={iniciales} />} nombre={yo.nombre} email={yo.email} whatsapp={p?.whatsapp ?? null} tratamiento={yo.tratamiento} alta={fechaLarga(yo.fecha_alta, yo.zona_horaria)} alumno={alumno} /> },
    { id: "plan", titulo: "Plan y pago", panel: <MiPlan yo={yo} /> },
    { id: "avisos", titulo: "Avisos", panel: <AvisosEmail activo={p?.avisos_email ?? true} /> },
    ...(alumno && yo.plan === "completo" ? [{ id: "github", titulo: "GitHub", panel: <GithubUsuario usuario={(p?.github_usuario as string | null) ?? null} estado={(p?.github_estado as string) ?? "sin_pedir"} /> }] : []),
    ...(alumno ? [{ id: "privacidad", titulo: "Privacidad", panel: <MisDatos pedido={b ? fecha(b.pedido_en as string) : null} /> }] : []),
  ];
  const historia = [
    { cuando: fecha(yo.fecha_alta), que: "Te uniste", detalle: plan, hecho: true },
    ...(avance ? [{ cuando: avance.hechas ? "Hecho" : "Por hacer", que: "Primera clase", detalle: `${avance.hechas} de ${avance.total} clases`, hecho: avance.hechas > 0 }] : []),
    ...(nivel?.siguiente ? [{ cuando: `A ${cifra(nivel.faltan)} pts`, que: nivel.siguiente, detalle: "Siguiente certificado", hecho: false }] : []),
    ...(yo.acceso_hasta && yo.plan === "completo" ? [{ cuando: fecha(yo.acceso_hasta), que: "Fin del programa", detalle: "Renovar o pasar al Club", hecho: false }] : []),
  ];
  return (
    <div className="perfil-d">
      <aside className="pd-lienzo pasaporte pd-entra">
        <div className="pd-aurora" aria-hidden="true"><i /><i /><i /></div><div className="pd-rejilla" aria-hidden="true" />
        <span className="pd-etiqueta">Pasaporte Maestria</span>
        <div className="pp-quien">
          <span className="pp-foto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {foto ? <img src={foto} alt="" /> : iniciales}
            {nivel && <span className="pp-sello"><Insignia clave={nivel.clave as ClaveNivel} tam={34} /></span>}
          </span>
          <div>
            <small>{alumno ? "Alumno" : "Equipo"} · desde {fecha(yo.fecha_alta)}</small>
            <h2>{yo.nombre}</h2>
            {nivel && <p>Nivel <b>{nivel.nombre}</b></p>}
          </div>
        </div>
        {nivel && (
          <div className="pp-nivel">
            <div><span>{cifra(nivel.puntos)} pts</span>{nivel.siguiente && <span>{nivel.siguiente} · {cifra(nivel.siguientePuntos ?? 0)}</span>}</div>
            <i style={{ width: `${pct}%` }} />
          </div>
        )}
        {alumno && (
          <div className="pp-cifras">
            <div><b>{puesto ? `${puesto}.º` : "—"}</b><small>Ranking</small></div>
            <div><b>{avance?.hechas ?? 0}</b><small>{avance?.hechas === 1 ? "Clase" : "Clases"}</small></div>
            <div><b>{niveles?.certificados.length ?? 0}</b><small>Certif.</small></div>
          </div>
        )}
        <div className="pp-plan">
          <div><b>{plan}</b>{yo.acceso_hasta && <small>Válido hasta el {fecha(yo.acceso_hasta)}</small>}</div>
          <span className={`pp-estado ${estado.clase}`}>{estado.texto}</span>
        </div>
        {nivel && rk && <SubirNivel nivel={nivel} formas={{ reglas: rk.reglas, continuar: "/classroom", club: yo.plan === "membresia" }} className="btn blanco pp-subir" />}
        <p className="pp-mrz" aria-hidden="true">{`P<MAESTRIA<<${yo.nombre.toUpperCase().replace(/\s+/g, "<")}<<<<<<`}</p>
      </aside>
      <div className="perfil-der">
        <PestanasPerfil paneles={paneles} />
        {niveles && <ColeccionCertificados yo={yo} datos={niveles} />}
        {alumno && (
          <section className="pd-vidrio historia-p">
            <span className="pd-etiqueta">Tu historia</span>
            <ol>
              {historia.map((h) => (
                <li key={h.que} className={h.hecho ? "hecho" : undefined}><i /><small>{h.cuando}</small><b>{h.que}</b><span>{h.detalle}</span></li>
              ))}
            </ol>
          </section>
        )}
      </div>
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
