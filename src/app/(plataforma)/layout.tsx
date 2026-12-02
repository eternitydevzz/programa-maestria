// Marco con menú lateral y cabecera para todas las páginas de la plataforma (el acceso va fuera).
// La sesión se lee dentro de Suspense (Cache Components). Pausado o vencido → /pausado (sin menú).
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AvanceTarjeta } from "@/components/Progreso";
import { FijarPlan, FijarRol, FijarSecciones, Shell } from "@/components/Shell";
import { exigirSesion, tieneAcceso, usuarioActual } from "@/lib/dal";
import { SimularSemana } from "@/components/equipo/SimularSemana";
import { MenuCuenta } from "@/components/MenuCuenta";
import { SentryUsuario } from "@/components/SentryUsuario";
import { Bienvenida } from "@/components/niveles/Bienvenida";
import { Celebracion } from "@/components/niveles/Celebracion";
import { ModuloDesbloqueado } from "@/components/modulos/ModuloDesbloqueado";
import { Avisos } from "@/components/avisos/Avisos";
import { Sancion } from "@/components/sancion/Sancion";
import { AvisosAdmin } from "@/components/avisos/AvisosAdmin";
import { FijarZona } from "@/components/perfil/FijarZona";
import { PonTuFoto } from "@/components/perfil/PonTuFoto";
import { AntesDeEmpezar } from "@/components/onboarding/AntesDeEmpezar";
import { leerOnboarding } from "@/lib/datos/onboarding";
import { tieneFoto } from "@/lib/foto-obligatoria";
import { FijarPopupSubirPlan } from "@/components/planes/PopupSubirPlan";
import { leerPopupSubirPlan } from "@/lib/datos/ajustes-panel";
import { leerAvance, vistaDe } from "@/lib/datos/programa";
import { esEquipo, leerSecciones } from "@/lib/datos/secciones";
import { urlFoto } from "@/lib/foto-perfil";

async function Avance() {
  const yo = await usuarioActual();
  if (!yo || yo.rol !== "alumno" || !tieneAcceso(yo)) return null;
  return (
    <>
      <FijarPlan club={yo.plan === "membresia"} />
      {yo.plan === "membresia" && <FijarPopupSubirPlan textos={await leerPopupSubirPlan()} />}
      <FijarZona actual={yo.zona_horaria} />
      <AvanceTarjeta {...await leerAvance(yo)} />
    </>
  );
}

// El rol para el menú (el equipo ve «Panel»). Lo que de verdad protege el panel es exigirRol en cada página y acción.
// Y las secciones del menú (engranaje del admin): qué se ve y para qué plan. Lo que protege es cada página y la base de datos.
async function Rol() {
  const yo = await usuarioActual();
  if (!yo) return null;
  return (
    <>
      <FijarRol rol={yo.rol} />
      <FijarSecciones ajustes={await leerSecciones()} plan={yo.plan} equipo={esEquipo(yo)} admin={yo.rol === "admin"} />
    </>
  );
}

async function Usuario() {
  const yo = await usuarioActual();
  if (!yo) return null;
  const iniciales = yo.nombre.split(" ").slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
  const foto = await urlFoto(yo);
  // «Ver como alumno» (A2): solo editor y admin, dentro del menú del avatar (Cristian, 3 nov)
  const sim = yo.rol === "editor" || yo.rol === "admin" ? (await vistaDe(yo)).sim : null;
  return (
    <MenuCuenta
      nombre={yo.nombre}
      email={yo.email}
      // eslint-disable-next-line @next/next/no-img-element
      avatar={<i className="avatar">{foto ? <img src={foto} alt="" /> : iniciales}</i>}
      verComo={yo.rol === "editor" || yo.rol === "admin" ? <SimularSemana actual={sim} /> : undefined}
      simulando={Boolean(sim)}
    />
  );
}

async function Puerta({ children }: { children: React.ReactNode }) {
  const yo = await exigirSesion();
  // Pausado o vencido: página aparte, sin menú, como maquetas/pausado.html (L5, Cristian 31 oct)
  if (!tieneAcceso(yo)) redirect("/pausado");
  // Primero «Antes de empezar» (Cristian, 30 nov: preguntas → contrato → vídeo → grupo → agencia). Sin contrato no entra
  const onboarding = await leerOnboarding(yo);
  if (onboarding.paso) {
    return (
      <>
        <SentryUsuario id={yo.id} />
        <AntesDeEmpezar estado={onboarding} nombre={yo.nombre} />
      </>
    );
  }
  // Después, la foto obligatoria (Cristian, 4 nov y 30 nov): todos, también el equipo y quien ya había entrado antes
  if (!tieneFoto(yo)) {
    const iniciales = yo.nombre.split(" ").slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
    return (
      <>
        <SentryUsuario id={yo.id} />
        <PonTuFoto nombre={yo.nombre} iniciales={iniciales} />
      </>
    );
  }
  return (
    <>
      {/* Su email rebota (o el admin le quitó los emails): que lo cambie (Cristian, 1 nov). Solo a los alumnos: al equipo,
          nunca (Cristian, 3 nov) */}
      <SentryUsuario id={yo.id} />
      {yo.email_rebota && yo.rol === "alumno" && (
        <Link href="/perfil#email" className="franja-impago">
          Tu email no es válido, cámbialo en tu perfil por favor. <b>Cambiar email →</b>
        </Link>
      )}
      {yo.estado === "aviso_impago" && (
        <Link href="/perfil" className="franja-impago">
          <b>Tu pago falló.</b> Actualízalo hoy para no perder el acceso →
        </Link>
      )}
      {children}
      {/* Fase 8: bienvenida (solo la primera vez) y celebración al subir de nivel (espera a la bienvenida).
          Mejoras, Fase 5: popup de módulo nuevo (espera a las dos; nunca las tapa). Contrato C3 (1 dic): los avisos del
          alumno (oleada 3) y el de los admins (oleada 2) van después, hoy vacíos */}
      <Suspense fallback={null}>
        <Sancion />
        <Bienvenida />
        <Celebracion />
        <ModuloDesbloqueado />
        <Avisos />
        <AvisosAdmin />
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
