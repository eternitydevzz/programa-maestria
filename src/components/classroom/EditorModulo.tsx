"use client";
// Editar un módulo desde el propio Classroom, sin ir al panel (Cristian, 2 nov: «que se pueda cambiar todo, pero
// simple»): título, portada, qué ve el alumno (Visible · Próximamente · Oculto), quién lo ve (Club / completo), cuándo
// se abre (semanas con − / + o una fecha), moverlo de sitio y borrarlo (Cristian, 2 nov: «más visual y fácil que en el
// panel»). Cada cambio se guarda al momento y la página se recarga con él.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Icon } from "@/components/Icon";
import { Modal } from "@/components/ui/Modal";
import { borrarModulo, crearModulo, guardarModulo, ordenarModulos, subirPortada } from "@/lib/acciones/contenido";
import type { ModuloTarjeta } from "@/lib/datos/programa";

// Lo que hace falta del panel para editar: la versión (para no pisar el cambio de otro) y si está visible
export type AjustesModulo = {
  version: string; oculto: boolean; publicado: boolean; proximamente: boolean;
  enMembresia: boolean; enCompleto: boolean; dripMembresia: number; dripCompleto: number; desbloqueoFecha: string | null;
};
export type Edicion = { orden: string[]; bonus: string[]; modulos: Record<string, AjustesModulo> };

type Modo = "visible" | "proximamente" | "oculto";
const MODOS: { modo: Modo; titulo: string; texto: string }[] = [
  { modo: "visible", titulo: "Visible", texto: "Se abre cuando le toca a cada alumno" },
  { modo: "proximamente", titulo: "Próximamente", texto: "Ve la tarjeta, pero no puede entrar" },
  { modo: "oculto", titulo: "Oculto", texto: "No lo ve ningún alumno, solo el equipo" },
];
const modoDe = (a: AjustesModulo): Modo => (a.oculto || !a.publicado ? "oculto" : a.proximamente ? "proximamente" : "visible");
const CAMBIOS_MODO = {
  visible: { publicado: true, oculto: false, proximamente: false },
  proximamente: { publicado: true, oculto: false, proximamente: true },
  oculto: { oculto: true },
} as const;
const diasDe = (semana: number) => (semana <= 1 ? "el día del alta" : `a los ${(semana - 1) * 7} días del alta`);
const hoyLocal = () => new Date().toLocaleDateString("en-CA");

// Semana del drip con − / +: se guarda al soltar (un clic, un cambio)
function Semana({ plan, valor, ocupado, alCambiar }: { plan: string; valor: number; ocupado: boolean; alCambiar: (n: number) => void }) {
  return (
    <div className="semana-ed">
      <b>{plan}</b>
      <div className="paso-sem">
        <button type="button" aria-label={`${plan}: una semana antes`} disabled={ocupado || valor <= 1} onClick={() => alCambiar(valor - 1)}>−</button>
        <span>Semana {valor}</span>
        <button type="button" aria-label={`${plan}: una semana después`} disabled={ocupado || valor >= 104} onClick={() => alCambiar(valor + 1)}>+</button>
      </div>
      <small>{diasDe(valor)}</small>
    </div>
  );
}

export function EditorModulo({ m, edicion }: { m: ModuloTarjeta; edicion: Edicion }) {
  const router = useRouter();
  const info = edicion.modulos[m.id];
  const [abierto, setAbierto] = useState(false);
  const [titulo, setTitulo] = useState(m.titulo);
  const [aviso, setAviso] = useState("");
  const [seguro, setSeguro] = useState(false);
  const [ocupado, empezar] = useTransition();
  // La versión más nueva (para no pisar el cambio de otro): la de la página o la que devuelve el último guardado
  const version = useRef(info?.version ?? "");
  useEffect(() => { if (info) version.current = info.version; }, [info]);
  // Lo cambiado aquí se ve al momento; cuando la página se recarga con los datos nuevos, mandan esos
  const [local, setLocal] = useState<{ de: AjustesModulo | undefined; val: Partial<AjustesModulo> }>({ de: info, val: {} });
  if (!info) return null;
  const aj: AjustesModulo = { ...info, ...(local.de === info ? local.val : {}) };
  // El bonus B01 tiene los mismos ajustes (Cristian, 2 nov), salvo moverlo (va siempre el último de «Abiertos») y
  // borrarlo (sin él, las grabaciones de los directos no tendrían dónde ir)
  const esBonus = edicion.bonus.includes(m.id);
  // Se mueve entre los módulos de la rejilla: el bonus va aparte y no cuenta como vecino
  const rejilla = edicion.orden.filter((id) => !edicion.bonus.includes(id));
  const pos = rejilla.indexOf(m.id);

  const guardar = (cambios: Parameters<typeof guardarModulo>[2], nuevo: Partial<AjustesModulo>) => {
    setLocal({ de: info, val: { ...(local.de === info ? local.val : {}), ...nuevo } });
    hacer(async () => {
      const r = await guardarModulo(m.id, version.current, cambios);
      if (r.ok) version.current = r.datos.version;
      else setLocal({ de: info, val: {} });
      return r;
    });
  };
  const modo = modoDe(aj);
  const porFecha = aj.desbloqueoFecha !== null;
  const hacer = (accion: () => Promise<{ ok: boolean; error?: { mensaje: string } }>, cerrar = false) =>
    empezar(async () => {
      setAviso("");
      const r = await accion();
      if (!r.ok) return setAviso(r.error?.mensaje ?? "No hemos podido guardar el cambio.");
      if (cerrar) setAbierto(false);
      router.refresh();
    });
  const mover = (paso: -1 | 1) => {
    const vecino = rejilla[pos + paso];
    if (pos < 0 || !vecino) return;
    const ids = [...edicion.orden];
    const a = ids.indexOf(m.id), b = ids.indexOf(vecino);
    [ids[a], ids[b]] = [ids[b], ids[a]];
    hacer(() => ordenarModulos(ids));
  };

  return (
    <>
      <button type="button" className="editar-boton" aria-label={`Editar ${m.titulo}`} onClick={() => { setTitulo(m.titulo); setSeguro(false); setAviso(""); setAbierto(true); }}>
        <Icon nombre="engranaje" />
      </button>
      <Modal abierto={abierto} onCerrar={() => setAbierto(false)} etiquetadoPor={`editar-${m.id}`}>
        <div className="editor-mod">
          <span className="mono">{m.codigo} · Editar módulo</span>
          <h2 id={`editar-${m.id}`}>{m.titulo}</h2>

          <label className="campo">
            <span>Título</span>
            <div className="fila">
              <input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={120} />
              <button type="button" className="btn" disabled={ocupado || titulo.trim() === m.titulo} onClick={() => guardar({ titulo: titulo.trim() }, {})}>Guardar</button>
            </div>
          </label>

          <div className="campo">
            <span>Portada</span>
            <div className="fila portada">
              {m.portada ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.portada} alt="" />
              ) : (
                <div className="sin-portada">Sin portada</div>
              )}
              <label className="btn-sec">
                Cambiar portada
                <input type="file" accept="image/*" hidden disabled={ocupado} onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const datos = new FormData();
                  datos.set("portada", f);
                  hacer(() => subirPortada(m.id, datos));
                  e.target.value = "";
                }} />
              </label>
            </div>
            <small>JPG, PNG o WebP de hasta 5 MB. Se recorta a 16:9.</small>
          </div>

          <div className="campo">
            <span>Qué ve el alumno</span>
            <div className="opciones-ed" role="radiogroup" aria-label="Qué ve el alumno">
              {MODOS.map((o) => (
                <button key={o.modo} type="button" role="radio" aria-checked={modo === o.modo} className={`opcion-ed ${o.modo}`} disabled={ocupado}
                  onClick={() => modo !== o.modo && guardar(CAMBIOS_MODO[o.modo], { ...CAMBIOS_MODO[o.modo] })}>
                  <i /><b>{o.titulo}</b><small>{o.texto}</small>
                </button>
              ))}
            </div>
          </div>

          <div className="campo">
            <span>Quién lo ve</span>
            <div className="opciones-ed dos">
              <button type="button" className="opcion-ed plan" aria-pressed={aj.enMembresia} disabled={ocupado} onClick={() => guardar({ enMembresia: !aj.enMembresia }, { enMembresia: !aj.enMembresia })}>
                <i /><b>Club</b><small>{aj.enMembresia ? "Lo ve" : "No lo ve"}</small>
              </button>
              <button type="button" className="opcion-ed plan" aria-pressed={aj.enCompleto} disabled={ocupado} onClick={() => guardar({ enCompleto: !aj.enCompleto }, { enCompleto: !aj.enCompleto })}>
                <i /><b>Programa completo</b><small>{aj.enCompleto ? "Lo ve" : "No lo ve"}</small>
              </button>
            </div>
            {!aj.enMembresia && !aj.enCompleto && <small className="aviso-ed">Así no lo ve ningún alumno.</small>}
          </div>

          {!esBonus && (
            <div className="campo">
              <span>Cuándo se abre</span>
              <div className="seg-ed" role="group" aria-label="Forma de desbloqueo">
                <button type="button" aria-pressed={!porFecha} disabled={ocupado} onClick={() => porFecha && guardar({ desbloqueoFecha: null }, { desbloqueoFecha: null })}>Por semanas</button>
                <button type="button" aria-pressed={porFecha} disabled={ocupado} onClick={() => !porFecha && guardar({ desbloqueoFecha: hoyLocal() }, { desbloqueoFecha: hoyLocal() })}>En una fecha</button>
              </div>
              {porFecha ? (
                <label className="fecha-ed">Se abre para todos el día
                  <input type="date" value={aj.desbloqueoFecha ?? ""} disabled={ocupado} onChange={(e) => e.target.value && guardar({ desbloqueoFecha: e.target.value }, { desbloqueoFecha: e.target.value })} />
                </label>
              ) : (
                <div className="semanas-ed">
                  <Semana plan="Club" valor={aj.dripMembresia} ocupado={ocupado} alCambiar={(n) => guardar({ dripMembresia: n }, { dripMembresia: n })} />
                  <Semana plan="Completo" valor={aj.dripCompleto} ocupado={ocupado} alCambiar={(n) => guardar({ dripCompleto: n }, { dripCompleto: n })} />
                </div>
              )}
              <small>La semana 1 es la del alta: se abre ese mismo día. La semana 2, a los 7 días.</small>
            </div>
          )}

          {!esBonus && <div className="campo">
            <span>Posición</span>
            <div className="fila">
              <button type="button" className="btn-sec" disabled={ocupado || pos <= 0} onClick={() => mover(-1)}><Icon nombre="izquierda" /> Antes</button>
              <button type="button" className="btn-sec" disabled={ocupado || pos < 0 || pos >= rejilla.length - 1} onClick={() => mover(1)}>Después <Icon nombre="derecha" /></button>
            </div>
            <small>Al moverlo cambia también la semana en que se abre.</small>
          </div>}

          {aviso && <p className="login-error" role="alert">{aviso}</p>}

          <div className="pie-editor">
            <Link className="btn-sec" href={`/admin/contenido?modulo=${m.id}`}>Abrir en el panel <Icon nombre="derecha" /></Link>
            {esBonus ? null : seguro ? (
              <span className="fila">
                <button type="button" className="btn peligro" disabled={ocupado} onClick={() => hacer(() => borrarModulo(m.id, info.version), true)}>Sí, borrar con sus {m.clasesTotal} clases</button>
                <button type="button" className="btn-sec" onClick={() => setSeguro(false)}>No</button>
              </span>
            ) : (
              <button type="button" className="btn-sec peligro" onClick={() => setSeguro(true)}>Borrar módulo</button>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}

// Tarjeta «+ Nuevo módulo» al final de los abiertos (solo el equipo). Se crea oculto y en borrador.
export function NuevoModulo() {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [aviso, setAviso] = useState("");
  const [ocupado, empezar] = useTransition();
  const crear = () =>
    empezar(async () => {
      const r = await crearModulo(titulo.trim());
      if (!r.ok) return setAviso(r.error.mensaje);
      setAbierto(false);
      setTitulo("");
      router.refresh();
    });
  return (
    <>
      <button type="button" className="mod nuevo-mod glass tarjeta" onClick={() => { setAviso(""); setAbierto(true); }}>
        <span className="mas">+</span>
        <b>Nuevo módulo</b>
        <small>Se crea oculto: lo publicas cuando esté listo</small>
      </button>
      <Modal abierto={abierto} onCerrar={() => setAbierto(false)} etiquetadoPor="nuevo-modulo">
        <form className="editor-mod" onSubmit={(e) => { e.preventDefault(); crear(); }}>
          <span className="mono">Classroom · Nuevo módulo</span>
          <h2 id="nuevo-modulo">Nuevo módulo</h2>
          <label className="campo">
            <span>Título</span>
            <input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={120} autoFocus placeholder="Por ejemplo: Ventas por WhatsApp" />
          </label>
          {aviso && <p className="login-error" role="alert">{aviso}</p>}
          <div className="pie-editor"><span /><button type="submit" className="btn" disabled={ocupado || titulo.trim().length < 2}>Crear módulo</button></div>
        </form>
      </Modal>
    </>
  );
}
