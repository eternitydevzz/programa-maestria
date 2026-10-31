// Marco con menú lateral y cabecera para todas las páginas de la plataforma (el acceso va fuera).
// La sesión se lee dentro de Suspense (Cache Components). Pausado o vencido → «Tu acceso está pausado».
import Link from "next/link";
import { Suspense } from "react";
import { GestionarPago } from "@/components/planes/GestionarPago";
import { AvanceTarjeta } from "@/components/Progreso";
import { FijarPlan, FijarRol, Shell } from "@/components/Shell";
import { exigirSesion, tieneAcceso, usuarioActual, type Perfil } from "@/lib/dal";
import { SimularSemana } from "@/components/equipo/SimularSemana";
import { Bienvenida } from "@/components/niveles/Bienvenida";
import { Celebracion } from "@/components/niveles/Celebracion";
import { FijarZona } from "@/components/perfil/FijarZona";
import { leerAvance, vistaDe } from "@/lib/datos/programa";
import { urlFoto } from "@/lib/foto-perfil";
import { clienteServidor } from "@/lib/supabase/servidor";

async function Avance() {
  const yo = await usuarioActual();
  if (!yo || yo.rol !== "alumno" || !tieneAcceso(yo)) return null;
  return (
    <>
      <FijarPlan club={yo.plan === "membresia"} />
      <FijarZona actual={yo.zona_horaria} />
      <AvanceTarjeta {...await leerAvance(yo)} />
    </>
  );
}

// El rol para el menú (el equipo ve «Panel»). Lo que de verdad protege el panel es exigirRol en cada página y acción.
async function Rol() {
  const yo = await usuarioActual();
  return yo ? <FijarRol rol={yo.rol} /> : null;
}

async function Usuario() {
  const yo = await usuarioActual();
  if (!yo) return null;
  const iniciales = yo.nombre.split(" ").slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
  const foto = await urlFoto(yo);
  return (
    <>
      {/* «Ver como alumno» (A2): solo editor y admin */}
      {(yo.rol === "editor" || yo.rol === "admin") && <SimularSemana actual={(await vistaDe(yo)).sim} />}
      <div className="usuario">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <i className="avatar">{foto ? <img src={foto} alt="" /> : iniciales}</i>
        <span>{yo.nombre}</span>
      </div>
    </>
  );
}

// Pausado o vencido: entra, pero solo ve esto (el contenido además lo corta RLS). Con el motivo (§7.1) y el botón
// que le sirve: si Stripe sigue reintentando, «Gestionar pago» (cambia la tarjeta y vuelve a entrar al momento);
// si la suscripción ya se canceló o terminó el completo, «Ver los planes».
async function AccesoPausado({ yo }: { yo: Perfil }) {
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
    // Tarjeta de maquetas/pausado.html
    <section className="pausado">
      <div className="caja glass aparece">
        <span className="pausa" aria-hidden="true">⏸</span>
        <h2>Tu acceso está pausado</h2>
        <p>{motivo}</p>
        <div className="guardado">✓ Tu progreso está guardado.</div>
        {reintentando && <GestionarPago principal />}
        <Link href="/planes" className={reintentando ? "btn-sec" : "btn"}>
          Ver los planes
        </Link>
      </div>
    </section>
  );
}

async function Puerta({ children }: { children: React.ReactNode }) {
  const yo = await exigirSesion();
  if (!tieneAcceso(yo)) return <AccesoPausado yo={yo} />;
  return (
    <>
      {yo.estado === "aviso_impago" && (
        <Link href="/perfil" className="franja-impago">
          <b>Tu pago falló.</b> Actualízalo hoy para no perder el acceso →
        </Link>
      )}
      {children}
      {/* Fase 8: bienvenida (solo la primera vez) y celebración al subir de nivel (espera a la bienvenida) */}
      <Suspense fallback={null}>
        <Bienvenida />
        <Celebracion />
      </Suspense>
    </>
  );
}

export default function LayoutPlataforma({ children }: LayoutProps<"/">) {
  return (
    <Shell
      avance={
        <Suspense fallback={null}>
          <Rol />
          <Avance />
        </Suspense>
      }
      usuario={
        <Suspense fallback={null}>
          <Usuario />
        </Suspense>
      }
    >
      <Suspense fallback={<p className="cargando">Cargando…</p>}>
        <Puerta>{children}</Puerta>
      </Suspense>
    </Shell>
  );
}
