// Marco con menú lateral y cabecera para todas las páginas de la plataforma (el acceso va fuera).
// La sesión se lee dentro de Suspense (Cache Components). Pausado o vencido → «Tu acceso está pausado».
import Link from "next/link";
import { Suspense } from "react";
import { AvanceTarjeta } from "@/components/Progreso";
import { FijarPlan, Shell } from "@/components/Shell";
import { exigirSesion, tieneAcceso, usuarioActual } from "@/lib/dal";
import { leerAvance } from "@/lib/datos/programa";

async function Avance() {
  const yo = await usuarioActual();
  if (!yo || yo.rol !== "alumno" || !tieneAcceso(yo)) return null;
  return (
    <>
      <FijarPlan club={yo.plan === "membresia"} />
      <AvanceTarjeta {...await leerAvance(yo)} />
    </>
  );
}

async function Usuario() {
  const yo = await usuarioActual();
  if (!yo) return null;
  const iniciales = yo.nombre.split(" ").slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
  return (
    <div className="usuario">
      <i className="avatar">{iniciales}</i>
      <span>{yo.nombre}</span>
    </div>
  );
}

// Pausado o vencido: entra, pero solo ve esto (el contenido además lo corta RLS)
function AccesoPausado() {
  return (
    <section className="clase-cerrada glass aparece">
      <h2>Tu acceso está pausado</h2>
      <p>Tu progreso está guardado. Para volver a entrar, actualiza tu pago o escríbenos.</p>
      <Link href="/planes" className="btn">
        Ver los planes
      </Link>
    </section>
  );
}

async function Puerta({ children }: { children: React.ReactNode }) {
  const yo = await exigirSesion();
  if (!tieneAcceso(yo)) return <AccesoPausado />;
  return (
    <>
      {yo.estado === "aviso_impago" && (
        <Link href="/perfil" className="franja-impago">
          <b>Tu pago falló.</b> Actualízalo hoy para no perder el acceso →
        </Link>
      )}
      {children}
    </>
  );
}

export default function LayoutPlataforma({ children }: LayoutProps<"/">) {
  return (
    <Shell
      avance={
        <Suspense fallback={null}>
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
