"use client";
// Marco de la plataforma: menú lateral, cabecera y botón flotante de Maestro.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { Icon, type NombreIcono } from "@/components/Icon";
import { ProveedorSubirPlan, useSubirPlan } from "@/components/planes/PopupSubirPlan";
import { salir } from "@/lib/acciones/acceso";

// soloCompleto: en el Club sale con candado y abre el popup de subir de plan (§7.17)
type Item = { href: string; label: string; icono: NombreIcono; vivo?: boolean; soloCompleto?: boolean };

const PRINCIPAL: Item[] = [
  { href: "/inicio", label: "Inicio", icono: "inicio" },
  { href: "/classroom", label: "Classroom", icono: "classroom" },
  { href: "/comunidad", label: "Comunidad", icono: "comunidad" },
  { href: "/calendario", label: "Calendario", icono: "calendario", vivo: true, soloCompleto: true },
  { href: "/sistemas", label: "Sistemas", icono: "sistemas", soloCompleto: true },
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

function MenuItem({ item, activo, club, onClick }: { item: Item; activo: boolean; club: boolean; onClick: () => void }) {
  const { abrir } = useSubirPlan();
  if (club && item.soloCompleto) {
    return (
      <button type="button" className="m-item" onClick={() => { onClick(); abrir(item.label); }}>
        <Icon nombre={item.icono} />
        <span>{item.label}</span>
        <span className="cand" aria-label="Incluido en el programa completo"><Icon nombre="candado" /></span>
      </button>
    );
  }
  return (
    <Link href={item.href} className={`m-item${activo ? " activo" : ""}`} onClick={onClick} title={item.label}>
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

function Navegacion({ onNavegar, activa, club }: { onNavegar: () => void; activa?: string; club: boolean }) {
  return (
    <>
      {PRINCIPAL.map((item) => (
        <MenuItem key={item.href} item={item} activo={activa === item.href} club={club} onClick={onNavegar} />
      ))}
      <div className="m-etq">Herramientas IA</div>
      {HERRAMIENTAS.map((item) => (
        <MenuItem key={item.href} item={item} activo={activa === item.href} club={club} onClick={onNavegar} />
      ))}
    </>
  );
}

function NavegacionActiva({ onNavegar, club }: { onNavegar: () => void; club: boolean }) {
  const { actual } = useActual();
  return <Navegacion onNavegar={onNavegar} activa={actual?.href} club={club} />;
}

// Páginas que no están en el menú lateral
const OTRAS: [string, string][] = [["/perfil", "Perfil"], ["/admin", "Panel"]];

function TituloPagina() {
  const { ruta, actual } = useActual();
  return <>{actual?.label ?? OTRAS.find(([r]) => ruta.startsWith(r))?.[1] ?? "Código Maestria"}</>;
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

// usuario: nombre y avatar, pintados en el servidor dentro de Suspense (vienen de la sesión)
// Menú plegado (72 px) recordado en el navegador, como la Biblioteca
function suscribirPlegado(aviso: () => void) {
  addEventListener("cm-menu", aviso);
  return () => removeEventListener("cm-menu", aviso);
}
const leerPlegado = () => {
  try {
    return localStorage.getItem("cm-menu") === "plegado";
  } catch {
    return false;
  }
};
function alternarPlegado() {
  try {
    localStorage.setItem("cm-menu", leerPlegado() ? "abierto" : "plegado");
  } catch {
    // Sin almacenamiento: no se recuerda
  }
  dispatchEvent(new Event("cm-menu"));
}

// ¿Es del Club? Lo fija el servidor dentro de Suspense (<FijarPlan>), porque la sesión no se lee fuera de él.
// Con él, Calendario y Sistemas salen con candado y abren el popup de subir de plan.
let clubActual = false;
const avisosPlan = new Set<() => void>();
const suscribirPlan = (aviso: () => void) => {
  avisosPlan.add(aviso);
  return () => avisosPlan.delete(aviso);
};
export function FijarPlan({ club }: { club: boolean }) {
  useEffect(() => {
    clubActual = club;
    avisosPlan.forEach((a) => a());
  }, [club]);
  return null;
}

export function Shell({ children, avance, usuario }: { children: ReactNode; avance: ReactNode; usuario: ReactNode }) {
  return (
    <ProveedorSubirPlan>
      <Marco avance={avance} usuario={usuario}>
        {children}
      </Marco>
    </ProveedorSubirPlan>
  );
}

function Marco({ children, avance, usuario }: { children: ReactNode; avance: ReactNode; usuario: ReactNode }) {
  const club = useSyncExternalStore(suscribirPlan, () => clubActual, () => false);
  const [abierto, setAbierto] = useState(false);
  const tema = useSyncExternalStore(suscribirTema, leerTema, () => "claro");
  const plegado = useSyncExternalStore(suscribirPlegado, leerPlegado, () => false);
  const cerrar = () => setAbierto(false);

  return (
    <div className={[abierto && "menu-abierto", plegado && "plegado"].filter(Boolean).join(" ") || undefined}>
      <div className="fondo" />
      <aside className="menu" aria-label="Menú principal">
        <Link href="/inicio" className="marca" onClick={cerrar}>
          <i>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marca/logo.png" alt="" />
          </i>
          <span>
            Código Maestr<b>IA</b>
          </span>
        </Link>
        <button type="button" className="plegar" aria-label={plegado ? "Abrir el menú" : "Plegar el menú"} onClick={alternarPlegado}>
          <Icon nombre="izquierda" />
        </button>
        <nav>
          <Suspense fallback={<Navegacion onNavegar={cerrar} club={club} />}>
            <NavegacionActiva onNavegar={cerrar} club={club} />
          </Suspense>
        </nav>
        {avance}
      </aside>
      <div className="menu-velo" onClick={cerrar} />

      <div className="contenido">
        <div className="bandera" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marca/bandera.png" alt="" />
        </div>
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
            <button
              type="button"
              className="redondo"
              aria-label={tema === "oscuro" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
              onClick={cambiarTema}
            >
              <Icon nombre={tema === "oscuro" ? "sol" : "luna"} />
            </button>
            {usuario}
            <form action={salir}>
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
