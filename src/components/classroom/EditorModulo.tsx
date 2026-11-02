"use client";
// Editar un módulo desde el propio Classroom, sin ir al panel (Cristian, 2 nov: «que se pueda cambiar todo, pero
// simple»): título, portada, visible para los alumnos, moverlo de sitio y borrarlo. El desbloqueo (semanas o fecha) y
// los planes siguen en el panel, con un enlace. Cada cambio se guarda al momento y la página se recarga con él.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Icon } from "@/components/Icon";
import { Modal } from "@/components/ui/Modal";
import { borrarModulo, crearModulo, guardarModulo, ordenarModulos, subirPortada } from "@/lib/acciones/contenido";
import type { ModuloTarjeta } from "@/lib/datos/programa";

// Lo que hace falta del panel para editar: la versión (para no pisar el cambio de otro) y si está visible
export type Edicion = { orden: string[]; bonus: string[]; modulos: Record<string, { version: string; oculto: boolean; publicado: boolean }> };

export function EditorModulo({ m, edicion }: { m: ModuloTarjeta; edicion: Edicion }) {
  const router = useRouter();
  const info = edicion.modulos[m.id];
  const [abierto, setAbierto] = useState(false);
  const [titulo, setTitulo] = useState(m.titulo);
  const [aviso, setAviso] = useState("");
  const [seguro, setSeguro] = useState(false);
  const [ocupado, empezar] = useTransition();
  if (!info) return null;
  const visible = info.publicado && !info.oculto;
  // El bonus B01 tiene los mismos ajustes (Cristian, 2 nov), salvo moverlo (va siempre el último de «Abiertos») y
  // borrarlo (sin él, las grabaciones de los directos no tendrían dónde ir)
  const esBonus = edicion.bonus.includes(m.id);
  // Se mueve entre los módulos de la rejilla: el bonus va aparte y no cuenta como vecino
  const rejilla = edicion.orden.filter((id) => !edicion.bonus.includes(id));
  const pos = rejilla.indexOf(m.id);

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
              <button type="button" className="btn" disabled={ocupado || titulo.trim() === m.titulo} onClick={() => hacer(() => guardarModulo(m.id, info.version, { titulo: titulo.trim() }))}>Guardar</button>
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

          <label className="interruptor">
            <input type="checkbox" checked={visible} disabled={ocupado} onChange={(e) => hacer(() => guardarModulo(m.id, info.version, e.target.checked ? { publicado: true, oculto: false } : { oculto: true }))} />
            <span><b>Visible para los alumnos</b><small>{visible ? "Lo ven los alumnos de sus planes, cuando les toca." : "Oculto: solo lo ve el equipo."}</small></span>
          </label>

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
            <Link className="btn-sec" href={`/admin/contenido?modulo=${m.id}`}>Desbloqueo y planes en el panel <Icon nombre="derecha" /></Link>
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
