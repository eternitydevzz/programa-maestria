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
import { EngranajeSeccion, etiquetaSeccion } from "@/components/EngranajeSeccion";
import { Mascota } from "@/components/Mascota";
import type { Plan } from "@/lib/dal";
import { marcarMenuPlegado } from "@/lib/menu-plegado";
import { accesoA, porDefecto, type Acceso, type AjustesSecciones, type Seccion } from "@/lib/secciones/secciones";

// seccion: la decide el engranaje del admin (ajustes.secciones): oculta, o para el Club, el completo o los dos. Si el
// Club no la tiene y el completo sí, le sale con candado y abre el popup de subir de plan (§7.17). Inicio, siempre.
type Item = { href: string; label: string; icono: NombreIcono; vivo?: boolean; seccion?: Seccion };

const PRINCIPAL: Item[] = [
  { href: "/inicio", label: "Inicio", icono: "inicio" },
  { href: "/classroom", label: "Classroom", icono: "classroom", seccion: "classroom" },
  { href: "/comunidad", label: "Comunidad", icono: "comunidad", seccion: "comunidad" },
  { href: "/ranking", label: "Ranking", icono: "trofeo", seccion: "ranking" },
  { href: "/calendario", label: "Calendario", icono: "calendario", vivo: true, seccion: "calendario" },
  { href: "/sistemas", label: "Sistemas", icono: "sistemas", seccion: "sistemas" },
  { href: "/notas", label: "Mis notas", icono: "libro", seccion: "notas" },
  { href: "/tareas", label: "Mis tareas", icono: "check", seccion: "tareas" },
  { href: "/bolsa", label: "Bolsa de trabajo", icono: "capas", seccion: "bolsa" },
  { href: "/canjear", label: "Canjear puntos", icono: "estrella", seccion: "canjear" },
  { href: "/buzon", label: "Buzón de mejoras", icono: "megafono", seccion: "buzon" },
  { href: "/mentor", label: "Tu mentor", icono: "usuario", seccion: "mentor" },
  // Contrato C1: oculta en el engranaje hasta que Cristian diga que se enseñe (el equipo la ve para revisarla)
  { href: "/carreras", label: "Carreras", icono: "play", seccion: "carreras" },
];
const HERRAMIENTAS: Item[] = [
  { href: "/maestro", label: "Maestro", icono: "maestro", seccion: "maestro" },
  { href: "/simulador", label: "Simulador de ventas", icono: "herramienta", seccion: "simulador" },
];
// Menú propio del Panel (§8, maqueta marca.js): solo las secciones que ya existen, cada una para sus roles
type Rol = "alumno" | "editor" | "revisor" | "admin";
const PANEL: (Item & { roles: Rol[] })[] = [
  { href: "/admin/resumen", label: "Resumen", icono: "inicio", roles: ["admin"] },
  { href: "/admin/alumnos", label: "Alumnos", icono: "usuario", roles: ["admin", "revisor"] },
  { href: "/admin/solicitudes", label: "Solicitudes", icono: "usuario", roles: ["admin"] },
  { href: "/admin/contenido", label: "Contenido", icono: "libro", roles: ["editor", "admin"] },
  { href: "/admin/respuestas", label: "Respuestas", icono: "maestro", roles: ["editor", "admin"] },
  { href: "/admin/tests", label: "Tests", icono: "check", roles: ["editor", "admin"] },
  { href: "/admin/sistemas", label: "Sistemas", icono: "sistemas", roles: ["editor", "admin"] },
  { href: "/admin/directos", label: "Directos", icono: "video", roles: ["admin", "editor", "revisor"] },
  { href: "/admin/entregables", label: "Entregables", icono: "check", roles: ["revisor", "admin"] },
  { href: "/admin/tareas", label: "Tareas", icono: "check", roles: ["revisor", "admin"] },
  { href: "/admin/bolsa", label: "Bolsa", icono: "capas", roles: ["revisor", "admin"] },
  { href: "/admin/canjes", label: "Canjes", icono: "estrella", roles: ["admin"] },
  { href: "/admin/mentor", label: "Mentor", icono: "usuario", roles: ["admin"] },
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
// Oscuro por defecto desde el rebranding (Cristian, 3 dic: «oscuro por defecto»)
const leerTema = () => document.documentElement.dataset.tema ?? "oscuro";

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
  const vista = useSyncExternalStore(suscribirVista, () => vistaActual, () => null);
  const acceso = accesoDe(item, vista, club);
  if (acceso === "no_existe") return null;
  const enlace = acceso === "candado" ? (
    <button type="button" className="m-item" onClick={() => { onClick(); abrir(item.label); }}>
      <Icon nombre={item.icono} />
      <span>{item.label}</span>
      <span className="cand" aria-label="Incluido en el programa completo"><Icon nombre="candado" /></span>
    </button>
  ) : (
    <Link href={item.href} className={`m-item${activo ? " activo" : ""}`} onClick={onClick} title={item.label}>
      <Icon nombre={item.icono} />
      <span>{item.label}</span>
      {item.vivo && <i className="vivo" aria-label="Sesiones en directo" />}
    </Link>
  );
  return <ConEngranaje item={item} vista={vista}>{enlace}</ConEngranaje>;
}

// El admin ve, al lado de cada sección, su engranaje y cómo está si no es lo normal («Oculta», «Solo Club»…)
function ConEngranaje({ item, vista, children }: { item: Pick<Item, "label" | "seccion">; vista: Vista | null; children: ReactNode }) {
  if (!item.seccion || !vista?.admin) return children;
  const ajuste = vista.ajustes[item.seccion];
  const etiqueta = etiquetaSeccion(ajuste);
  return (
    <div className="m-fila">
      {children}
      {etiqueta && <span className="m-estado">{etiqueta}</span>}
      <EngranajeSeccion seccion={item.seccion} nombre={item.label} ajuste={ajuste} />
    </div>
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
  ["rutas", "Rutas", 5], ["guias", "Guías PDF", 58], ["rapidas", "Guías rápidas", 313], ["prompts", "Prompts", 116],
  ["skills", "Skills y plugins", 66], ["mcp", "MCP", 19], ["herramientas", "Herramientas", 66], ["posts", "De mis posts", 20], ["repos", "Mapa de repos", 64],
  ["pro", "Maestria Pro", 10],   // manuales solo de Programa (data/maestria-pro; Cristian, 6 nov). Un test exige que cuadre con esa carpeta
];
// La ruta llega de NavegacionActiva (dentro de Suspense): aquí no se lee la URL, porque el menú de carga va fuera
function MenuBiblioteca({ onNavegar, ruta, club }: { onNavegar: () => void; ruta?: string; club: boolean }) {
  const { abrir } = useSubirPlan();
  const vista = useSyncExternalStore(suscribirVista, () => vistaActual, () => null);
  const item = { label: "Biblioteca", seccion: "biblioteca" as const };
  const acceso = accesoDe(item, vista, club);
  const dentro = !!ruta && (ruta.startsWith("/biblioteca") || ruta.startsWith("/recursos"));
  if (acceso === "no_existe") return null;
  if (acceso === "candado") return (
    <button type="button" className="m-item" onClick={() => { onNavegar(); abrir("Biblioteca"); }}>
      <Icon nombre="libro" />
      <span>Biblioteca</span>
      <span className="cand" aria-label="Incluido en el programa completo"><Icon nombre="candado" /></span>
    </button>
  );
  return (
    <ConEngranaje item={item} vista={vista}>
    <details className="m-desp" open={dentro || undefined}>
      <summary className={`m-item${dentro ? " activo" : ""}`}>
        <Icon nombre="libro" />
        <span>Biblioteca</span>
        <span className="flecha"><Icon nombre="abajo" /></span>
      </summary>
      <div className="m-sub">
        {SECCIONES_BIBLIOTECA.map(([id, texto, n]) => (
          <Link key={id} href={`/biblioteca?seccion=${id}`} onClick={onNavegar} className={id === "pro" ? "destacado" : undefined}>
            {id === "pro" && <Icon nombre="estrella" />}{texto}<em>{n}</em>
          </Link>
        ))}
      </div>
    </details>
    </ConEngranaje>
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
      <MenuBiblioteca onNavegar={onNavegar} ruta={ruta} club={club} />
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

// Mascota «Maestro» en lugar del botón flotante (Cristian, 3 dic). Sus accesos respetan las secciones de cada plan
const ACCESOS_MASCOTA: { href: string; texto: string; seccion: Seccion }[] = [
  { href: "/maestro", texto: "Pregúntale a Maestro", seccion: "maestro" },
  { href: "/classroom", texto: "Seguir en el Classroom", seccion: "classroom" },
  { href: "/comunidad", texto: "Comunidad", seccion: "comunidad" },
  { href: "/calendario", texto: "Calendario", seccion: "calendario" },
  { href: "/notas", texto: "Mis notas", seccion: "notas" },
];
function BotonMaestro() {
  const { ruta } = useActual();
  const club = useSyncExternalStore(suscribirPlan, () => clubActual, () => false);
  const vista = useSyncExternalStore(suscribirVista, () => vistaActual, () => null);
  if (ruta.startsWith("/maestro") || accesoDe({ seccion: "maestro" }, vista, club) !== "ve") return null;
  return <Mascota accesos={ACCESOS_MASCOTA.filter((a) => accesoDe({ seccion: a.seccion }, vista, club) === "ve")} />;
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
  const plegar = !leerPlegado();
  try {
    localStorage.setItem("cm-menu", plegar ? "plegado" : "abierto");
  } catch {
    // Sin almacenamiento: no se recuerda
  }
  marcarMenuPlegado(plegar);   // la clase del <html> (SCRIPT_MENU) sigue a la preferencia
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
// Los ajustes de las secciones y quién mira (plan, equipo, admin), fijados igual desde el servidor
type Vista = { ajustes: AjustesSecciones; plan: Plan | null; equipo: boolean; admin: boolean };
let vistaActual: Vista | null = null;
const avisosVista = new Set<() => void>();
const suscribirVista = (aviso: () => void) => {
  avisosVista.add(aviso);
  return () => avisosVista.delete(aviso);
};
export function FijarSecciones({ ajustes, plan, equipo, admin }: Vista) {
  useEffect(() => {
    vistaActual = { ajustes, plan, equipo, admin };
    avisosVista.forEach((a) => a());
  }, [ajustes, plan, equipo, admin]);
  return null;
}
// Hasta que llega del servidor: lo de siempre (el Club ya sabe que es Club por FijarPlan)
function accesoDe(item: { seccion?: Seccion }, vista: Vista | null, club: boolean): Acceso {
  if (!item.seccion) return "ve";
  if (!vista) return club ? accesoA(porDefecto(item.seccion), "membresia", false) : "ve";
  return accesoA(vista.ajustes[item.seccion], vista.plan, vista.equipo);
}

// ¿La ve quien mira? Para los enlaces de otras pantallas a una sección (Subir de nivel…): sin ellos, no llevan a «no existe»
export function useVeSeccion(seccion: Seccion): boolean {
  const club = useSyncExternalStore(suscribirPlan, () => clubActual, () => false);
  const vista = useSyncExternalStore(suscribirVista, () => vistaActual, () => null);
  return accesoDe({ seccion }, vista, club) === "ve";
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
  const tema = useSyncExternalStore(suscribirTema, leerTema, () => "oscuro");
  const plegado = useSyncExternalStore(suscribirPlegado, leerPlegado, () => false);
  const cerrar = () => setAbierto(false);

  return (
    <div className={[abierto && "menu-abierto", plegado && "plegado"].filter(Boolean).join(" ") || undefined}>
      {/* Fondo: en oscuro, luces azules que se mueven despacio, sombra en diagonal y grano (genesis.css) */}
      <div className="fondo"><i /><i /><i /><i className="sombra" /></div>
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
          {/* Buscador a la izquierda del todo; a la derecha campanita, tema y el avatar con su menú (Cristian, 3 nov) */}
          <Suspense fallback={null}>
            <Buscador />
          </Suspense>
          <div className="der">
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
