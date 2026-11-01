"use client";
// Marco de la plataforma: menú lateral, cabecera y botón flotante de Maestro.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { Icon, type NombreIcono } from "@/components/Icon";
import { Buscador } from "@/components/buscar/Buscador";
import { Campanita } from "@/components/notificaciones/Campanita";
import { ProveedorSubirPlan, useSubirPlan } from "@/components/planes/PopupSubirPlan";
import { ProveedorReproductor } from "@/components/video/ReproductorGlobal";
import { salir } from "@/lib/acciones/acceso";

// soloCompleto: en el Club sale con candado y abre el popup de subir de plan (§7.17)
type Item = { href: string; label: string; icono: NombreIcono; vivo?: boolean; soloCompleto?: boolean };

const PRINCIPAL: Item[] = [
  { href: "/inicio", label: "Inicio", icono: "inicio" },
  { href: "/classroom", label: "Classroom", icono: "classroom" },
  { href: "/comunidad", label: "Comunidad", icono: "comunidad" },
  { href: "/ranking", label: "Ranking", icono: "trofeo" },
  { href: "/calendario", label: "Calendario", icono: "calendario", vivo: true, soloCompleto: true },
  { href: "/sistemas", label: "Sistemas", icono: "sistemas", soloCompleto: true },
  { href: "/notas", label: "Mis notas", icono: "libro" },
];
const HERRAMIENTAS: Item[] = [
  { href: "/maestro", label: "Maestro", icono: "maestro" },
  { href: "/simulador", label: "Simulador de ventas", icono: "herramienta", soloCompleto: true },
];
// Menú propio del Panel (§8, maqueta marca.js): solo las secciones que ya existen, cada una para sus roles
type Rol = "alumno" | "editor" | "revisor" | "admin";
const PANEL: (Item & { roles: Rol[] })[] = [
  { href: "/admin/resumen", label: "Resumen", icono: "inicio", roles: ["admin"] },
  { href: "/admin/alumnos", label: "Alumnos", icono: "usuario", roles: ["admin", "revisor"] },
  { href: "/admin/solicitudes", label: "Solicitudes", icono: "usuario", roles: ["admin"] },
  { href: "/admin/contenido", label: "Contenido", icono: "libro", roles: ["editor", "admin"] },
  { href: "/admin/respuestas", label: "Respuestas", icono: "maestro", roles: ["editor", "admin"] },
  { href: "/admin/sistemas", label: "Sistemas", icono: "sistemas", roles: ["editor", "admin"] },
  { href: "/admin/directos", label: "Directos", icono: "video", roles: ["admin", "editor", "revisor"] },
  { href: "/admin/entregables", label: "Entregables", icono: "check", roles: ["revisor", "admin"] },
  { href: "/admin/equipo", label: "Equipo", icono: "escudo", roles: ["admin"] },
  { href: "/admin/anuncios", label: "Anuncios", icono: "megafono", roles: ["admin"] },
  { href: "/admin/simulador", label: "Simulador", icono: "herramienta", roles: ["admin"] },
  { href: "/admin/ia", label: "IA", icono: "maestro", roles: ["admin"] },
  { href: "/admin/ajustes", label: "Ajustes", icono: "herramienta", roles: ["admin"] },
];
const TODOS = [...PRINCIPAL, ...HERRAMIENTAS, ...PANEL];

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

// Biblioteca (maqueta marca.js): grupo plegable con sus 10 secciones; abierto dentro de la Biblioteca y sus fichas
// Con las cifras de la importación del 31 oct (scripts/importar-biblioteca.mjs), como la maqueta
const SECCIONES_BIBLIOTECA: [string, string, number][] = [
  ["rutas", "Rutas", 5], ["clases", "Clases en vídeo", 4], ["guias", "Guías PDF", 58], ["rapidas", "Guías rápidas", 313], ["prompts", "Prompts", 116],
  ["skills", "Skills y plugins", 66], ["mcp", "MCP", 19], ["herramientas", "Herramientas", 66], ["posts", "De mis posts", 20], ["repos", "Mapa de repos", 64],
];
// La ruta llega de NavegacionActiva (dentro de Suspense): aquí no se lee la URL, porque el menú de carga va fuera
function MenuBiblioteca({ onNavegar, ruta }: { onNavegar: () => void; ruta?: string }) {
  const dentro = !!ruta && (ruta.startsWith("/biblioteca") || ruta.startsWith("/recursos"));
  return (
    <details className="m-desp" open={dentro || undefined}>
      <summary className={`m-item${dentro ? " activo" : ""}`}>
        <Icon nombre="libro" />
        <span>Biblioteca</span>
        <span className="flecha"><Icon nombre="abajo" /></span>
      </summary>
      <div className="m-sub">
        {SECCIONES_BIBLIOTECA.map(([id, texto, n]) => (
          <Link key={id} href={`/biblioteca#${id}`} onClick={onNavegar}>{texto}<em>{n}</em></Link>
        ))}
      </div>
    </details>
  );
}

function Navegacion({ onNavegar, activa, club, rol, enPanel, ruta }: { onNavegar: () => void; activa?: string; club: boolean; rol?: Rol | null; enPanel?: boolean; ruta?: string }) {
  const delPanel = PANEL.filter((i) => rol && i.roles.includes(rol));
  if (enPanel)
    return (
      <>
        <div className="m-etq">Panel</div>
        {delPanel.map((item) => (
          <MenuItem key={item.href} item={item} activo={activa === item.href} club={false} onClick={onNavegar} />
        ))}
        <div className="m-etq">Volver</div>
        <MenuItem item={{ href: "/inicio", label: "A la plataforma", icono: "izquierda" }} activo={false} club={false} onClick={onNavegar} />
      </>
    );
  return (
    <>
      {PRINCIPAL.map((item) => (
        <MenuItem key={item.href} item={item} activo={activa === item.href} club={club} onClick={onNavegar} />
      ))}
      <MenuBiblioteca onNavegar={onNavegar} ruta={ruta} />
      <div className="m-etq">Herramientas IA</div>
      {HERRAMIENTAS.map((item) => (
        <MenuItem key={item.href} item={item} activo={activa === item.href} club={club} onClick={onNavegar} />
      ))}
      {delPanel.length > 0 && (
        <>
          <div className="m-etq">Equipo</div>
          <MenuItem item={{ href: delPanel[delPanel.length - 1].href, label: "Panel", icono: "escudo" }} activo={false} club={false} onClick={onNavegar} />
        </>
      )}
    </>
  );
}

function NavegacionActiva({ onNavegar, club, rol }: { onNavegar: () => void; club: boolean; rol: Rol | null }) {
  const { ruta, actual } = useActual();
  return <Navegacion onNavegar={onNavegar} activa={actual?.href} club={club} rol={rol} enPanel={ruta.startsWith("/admin")} ruta={ruta} />;
}

// Páginas que no están en el menú lateral
const OTRAS: [string, string][] = [["/perfil", "Perfil"], ["/admin", "Panel"], ["/biblioteca", "Biblioteca"], ["/recursos", "Biblioteca"], ["/notificaciones", "Avisos"]];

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
// El rol (equipo o alumno), fijado igual desde el servidor: con él sale «Panel» en el menú del equipo
let rolActual: Rol | null = null;
const avisosRol = new Set<() => void>();
const suscribirRol = (aviso: () => void) => {
  avisosRol.add(aviso);
  return () => avisosRol.delete(aviso);
};
export function FijarRol({ rol }: { rol: Rol }) {
  useEffect(() => {
    rolActual = rol;
    avisosRol.forEach((a) => a());
  }, [rol]);
  return null;
}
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
      <ProveedorReproductor>
        <Marco avance={avance} usuario={usuario}>
          {children}
        </Marco>
      </ProveedorReproductor>
    </ProveedorSubirPlan>
  );
}

function Marco({ children, avance, usuario }: { children: ReactNode; avance: ReactNode; usuario: ReactNode }) {
  const club = useSyncExternalStore(suscribirPlan, () => clubActual, () => false);
  const rol = useSyncExternalStore(suscribirRol, () => rolActual, () => null);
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
          <Suspense fallback={<Navegacion onNavegar={cerrar} club={club} rol={rol} />}>
            <NavegacionActiva onNavegar={cerrar} club={club} rol={rol} />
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
            <Suspense fallback="Código Maestria">
              <TituloPagina />
            </Suspense>
          </h1>
          <div className="der">
            <Suspense fallback={null}>
              <Buscador />
            </Suspense>
            <Suspense fallback={null}>
              <Campanita />
            </Suspense>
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
