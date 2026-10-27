"use client";
// Marco de la plataforma: menú lateral, cabecera y botón flotante de Maestro.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState, useSyncExternalStore, type ReactNode } from "react";
import { Icon, type NombreIcono } from "@/components/Icon";
import { SEMANA_ACTUAL, TOTAL_SEMANAS } from "@/lib/tipos";

type Item = { href: string; label: string; icono: NombreIcono; vivo?: boolean };

const PRINCIPAL: Item[] = [
  { href: "/inicio", label: "Inicio", icono: "inicio" },
  { href: "/classroom", label: "Classroom", icono: "classroom" },
  { href: "/comunidad", label: "Comunidad", icono: "comunidad" },
  { href: "/calendario", label: "Calendario", icono: "calendario", vivo: true },
  { href: "/sistemas", label: "Sistemas", icono: "sistemas" },
];
const HERRAMIENTAS: Item[] = [{ href: "/maestro", label: "Maestro", icono: "maestro" }];
const TODOS = [...PRINCIPAL, ...HERRAMIENTAS];

// Tema claro/oscuro guardado en el navegador; el script del <head> lo aplica antes de pintar
function suscribirTema(aviso: () => void) {
  const obs = new MutationObserver(aviso);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-tema"] });
  return () => obs.disconnect();
}
const leerTema = () => document.documentElement.dataset.tema ?? "claro";

function cambiarTema() {
  const nuevo = leerTema() === "oscuro" ? "claro" : "oscuro";
  document.documentElement.dataset.tema = nuevo;
  try {
    localStorage.setItem("cm-tema", nuevo);
  } catch {
    // Sin almacenamiento: el cambio vale solo para esta visita
  }
}

function MenuItem({ item, activo, onClick }: { item: Item; activo: boolean; onClick: () => void }) {
  return (
    <Link href={item.href} className={`m-item${activo ? " activo" : ""}`} onClick={onClick}>
      <Icon nombre={item.icono} />
      <span>{item.label}</span>
      {item.vivo && <i className="vivo" aria-label="Sesiones en directo" />}
    </Link>
  );
}

// Las piezas que leen la URL van dentro de <Suspense> (lo exige Next 16 con cacheComponents)
const useActual = () => {
  const ruta = usePathname();
  return { ruta, actual: TODOS.find((i) => ruta.startsWith(i.href)) };
};

function Navegacion({ onNavegar, activa }: { onNavegar: () => void; activa?: string }) {
  return (
    <>
      {PRINCIPAL.map((item) => (
        <MenuItem key={item.href} item={item} activo={activa === item.href} onClick={onNavegar} />
      ))}
      <div className="m-etq">Herramientas IA</div>
      {HERRAMIENTAS.map((item) => (
        <MenuItem key={item.href} item={item} activo={activa === item.href} onClick={onNavegar} />
      ))}
    </>
  );
}

function NavegacionActiva({ onNavegar }: { onNavegar: () => void }) {
  const { actual } = useActual();
  return <Navegacion onNavegar={onNavegar} activa={actual?.href} />;
}

function TituloPagina() {
  const { actual } = useActual();
  return <>{actual?.label ?? "Código MaestrIA"}</>;
}

function BotonMaestro() {
  const { ruta } = useActual();
  if (ruta.startsWith("/maestro")) return null;
  return (
    <Link href="/maestro" className="flota-maestro">
      <Icon nombre="maestro" />
      <span>Pregúntale a Maestro</span>
    </Link>
  );
}

export function Shell({ children, avance }: { children: ReactNode; avance: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  const tema = useSyncExternalStore(suscribirTema, leerTema, () => "claro");
  const cerrar = () => setAbierto(false);

  return (
    <div className={abierto ? "menu-abierto" : undefined}>
      <div className="fondo" />
      <aside className="menu" aria-label="Menú principal">
        <Link href="/inicio" className="marca" onClick={cerrar}>
          <i>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marca/maestria-marca.png" alt="" />
          </i>
          <span>
            Código Maestr<b>IA</b>
            <small>ACADEMIA · 2X</small>
          </span>
        </Link>
        <nav>
          <Suspense fallback={<Navegacion onNavegar={cerrar} />}>
            <NavegacionActiva onNavegar={cerrar} />
          </Suspense>
        </nav>
        {avance}
      </aside>
      <div className="menu-velo" onClick={cerrar} />

      <div className="contenido">
        <header className="cab glass">
          <button type="button" className="redondo menu-boton" aria-label="Abrir menú" onClick={() => setAbierto(true)}>
            <Icon nombre="menu" />
          </button>
          <h1>
            <Suspense fallback="Código MaestrIA">
              <TituloPagina />
            </Suspense>
          </h1>
          <div className="der">
            <span className="pildora">
              SEMANA {SEMANA_ACTUAL} / {TOTAL_SEMANAS}
            </span>
            <button
              type="button"
              className="redondo"
              aria-label={tema === "oscuro" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
              onClick={cambiarTema}
            >
              <Icon nombre={tema === "oscuro" ? "sol" : "luna"} />
            </button>
            <div className="usuario">
              <i className="avatar">JG</i>
              <span>Jose Gomez</span>
            </div>
            <form action="/api/logout" method="post">
              <button type="submit" className="btn-sec salir">
                Cerrar sesión
              </button>
            </form>
          </div>
        </header>
        <main className="pagina">{children}</main>
      </div>

      <Suspense fallback={null}>
        <BotonMaestro />
      </Suspense>
    </div>
  );
}
