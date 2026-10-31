"use client";
// Calendario de directos (plan §7.8, maqueta calendario.html): próximo directo con cuenta atrás y «Unirme» (popup «¿Qué es lo
// que te gustaría ver en esta clase?» → +20 una vez), la semana tipo, la vista Mes / Lista y las grabaciones (B01) con
// filtros. Las horas se programan en Nueva York y aquí se pintan en la zona del navegador del alumno.
import { useMemo, useState, useSyncExternalStore, type CSSProperties } from "react";
import { Icon } from "@/components/Icon";
import { Chip, Chips } from "@/components/ui/Chips";
import { Modal } from "@/components/ui/Modal";
import type { DirectoAlumno } from "@/lib/datos/directos";
import { enlaceGoogle, enZona, serie, ventana, type ConfigDirectos } from "@/lib/directos/horario";
export { ProximoMini } from "./ProximoMini";

const DIAS_SEMANA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const DIAS_LARGOS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
// En «r, g, b» (comunidad.css los usa como rgba(var(--c), …)). Como la maqueta: azul; las sesiones especiales, morado
const color = (d: DirectoAlumno) => (d.tipo === "especial" ? "164, 107, 255" : "0, 112, 248");
// La letra de cada día en «Semana tipo» (0 = domingo)
const LETRA = ["D", "L", "M", "X", "J", "V", "S"];

// Reloj del navegador (null en el servidor) y su zona
let reloj = { segundo: -1, fecha: new Date(0) };
function leerReloj(): Date {
  const s = Math.floor(Date.now() / 1000);
  if (s !== reloj.segundo) reloj = { segundo: s, fecha: new Date(s * 1000) };
  return reloj.fecha;
}
const suscribir = (aviso: () => void) => { const id = setInterval(aviso, 1000); return () => clearInterval(id); };
const useAhora = (): Date | null => useSyncExternalStore(suscribir, leerReloj, () => null);
const leerZona = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "America/New_York";
const useZona = (): string | null => useSyncExternalStore(() => () => {}, leerZona, () => null);

function Cuenta({ hasta, ahora }: { hasta: Date; ahora: Date }) {
  const s = Math.max(0, Math.floor((hasta.getTime() - ahora.getTime()) / 1000));
  const partes = [["días", Math.floor(s / 86400)], ["horas", Math.floor((s % 86400) / 3600)], ["min", Math.floor((s % 3600) / 60)], ["seg", s % 60]] as const;
  return <div className="cuenta">{partes.map(([e, v]) => <div key={e}><b>{String(v).padStart(2, "0")}</b><span>{e}</span></div>)}</div>;
}

// Popup antes de entrar (Cristian, 30 oct): al enviarlo, la sala y +20 puntos (una vez por directo)
function Unirme({ d, abierto, onCerrar }: { d: DirectoAlumno; abierto: boolean; onCerrar: () => void }) {
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [sala, setSala] = useState<string | null>(null);
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setError("");
    const r = await fetch(`/api/directos/${d.id}/unirme`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ que_quiere_ver: texto }) })
      .then((x) => x.json()).catch(() => ({ ok: false, error: { mensaje: "No hemos podido conectar. Inténtalo de nuevo." } }));
    setEnviando(false);
    if (r.ok) setSala(r.datos.enlace);
    else setError(r.error?.mensaje ?? "No hemos podido abrir la sala.");
  };
  return (
    <Modal abierto={abierto} onCerrar={onCerrar} etiquetadoPor="unirme-titulo">
      <div className="pop-unirme">
        <span className="mono">{sala ? d.titulo : `Antes de entrar · ${d.titulo}`}</span>
        {sala ? (
          <>
            <h3 id="unirme-titulo">¡Listo! Ya puedes entrar</h3>
            <p>{d.asistido ? "Ya tenías tu respuesta guardada." : "Gracias: el equipo lee las respuestas antes de empezar. Has sumado +20 puntos."}</p>
            <a className="btn" href={sala} target="_blank" rel="noopener noreferrer" onClick={onCerrar}>Entrar a la sala <Icon nombre="externo" /></a>
          </>
        ) : (
          <form onSubmit={enviar}>
            <h3 id="unirme-titulo">¿Qué es lo que te gustaría ver en esta clase?</h3>
            <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={3} maxLength={500} required minLength={3} placeholder="Ej.: cómo presento el precio de un sistema a una clínica dental" aria-label="Lo que te gustaría ver" />
            {error && <p className="error" role="alert">{error}</p>}
            <button type="submit" className="btn" disabled={enviando || texto.trim().length < 3}>{enviando ? "Abriendo la sala…" : "Enviar y entrar a la sala · +20 puntos →"}</button>
            <p className="nota-pop">El equipo lee las respuestas antes de empezar.</p>
          </form>
        )}
      </div>
    </Modal>
  );
}

function TarjetaDirecto({ d, ahora, zona, onUnirme }: { d: DirectoAlumno; ahora: Date; zona: string; onUnirme: () => void }) {
  const v = ventana(d.inicio, d.duracion_min, ahora.getTime());
  const z = enZona(d.inicio, zona);
  return (
    <section className="prox" style={{ "--c": color(d) } as CSSProperties}>
      <span className="mono"><i className="punto-vivo" />{v === "abierta" && ahora >= new Date(d.inicio) ? "En vivo ahora" : "Próximo directo"}{d.tipo === "especial" ? " · Especial" : ""} · {z.dia}</span>
      <h2>{d.titulo}</h2>
      <p>{z.hora} en tu hora · {enZona(d.inicio, "America/New_York").hora} en Nueva York · {d.duracion_min} min{d.host ? ` · con ${d.host}` : ""}</p>
      {d.descripcion && <p>{d.descripcion}</p>}
      {v === "pronto" && <Cuenta hasta={new Date(d.inicio)} ahora={ahora} />}
      <div className="acciones">
        <button type="button" className="btn" disabled={v !== "abierta"} onClick={onUnirme} title={v === "pronto" ? "Se activa 10 minutos antes" : undefined}>
          <Icon nombre="video" /> {d.asistido ? "Volver a la sala" : "Unirme"}
        </button>
        <a className="btn-sec" href={enlaceGoogle(d.titulo, d.inicio, d.duracion_min, d.descripcion ?? "")} target="_blank" rel="noopener noreferrer">
          <Icon nombre="calendario" /> Añadir a Google Calendar
        </a>
      </div>
      <p className="nota-unirme">«Unirme» se activa 10 minutos antes. Al entrar sumas +20 puntos.</p>
    </section>
  );
}

function Mes({ directos, ahora, zona, onElegir }: { directos: DirectoAlumno[]; ahora: Date; zona: string; onElegir: (d: DirectoAlumno) => void }) {
  const [desfase, setDesfase] = useState(0);
  const primero = new Date(ahora.getFullYear(), ahora.getMonth() + desfase, 1);
  const inicio = new Date(primero);
  inicio.setDate(1 - ((primero.getDay() + 6) % 7));
  const dias = Array.from({ length: 42 }, (_, i) => { const d = new Date(inicio); d.setDate(inicio.getDate() + i); return d; });
  const porDia = useMemo(() => {
    const m = new Map<string, DirectoAlumno[]>();
    for (const d of directos) { const k = enZona(d.inicio, zona).clave; m.set(k, [...(m.get(k) ?? []), d]); }
    return m;
  }, [directos, zona]);
  const clave = (f: Date) => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;
  const nombre = primero.toLocaleDateString("es-ES", { month: "long" });
  return (
    <>
      <div className="mes-nav">
        <h3>{nombre.charAt(0).toUpperCase() + nombre.slice(1)} {primero.getFullYear()}</h3>
        <div>
          <button type="button" className="redondo" aria-label="Mes anterior" onClick={() => setDesfase(desfase - 1)}><Icon nombre="izquierda" /></button>
          <button type="button" className="btn-sec" onClick={() => setDesfase(0)}>Hoy</button>
          <button type="button" className="redondo" aria-label="Mes siguiente" onClick={() => setDesfase(desfase + 1)}><Icon nombre="derecha" /></button>
        </div>
      </div>
      <div className="mes-grid">
        {DIAS_SEMANA.map((d) => <span className="dsem" key={d}>{d}</span>)}
        {dias.map((f) => (
          <div className={`dia${f.getMonth() !== primero.getMonth() ? " fuera" : ""}${f.toDateString() === ahora.toDateString() ? " hoy" : ""}`} key={f.toISOString()}>
            <b>{f.getDate()}</b>
            {(porDia.get(clave(f)) ?? []).map((d) => (
              <button key={d.id} type="button" className={`evento${ventana(d.inicio, d.duracion_min, ahora.getTime()) === "terminado" ? " pasado" : ""}`} style={{ "--c": color(d) } as CSSProperties} onClick={() => onElegir(d)}>
                <small>{enZona(d.inicio, zona).hora}</small>{d.titulo}
              </button>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

function Lista({ directos, ahora, zona, onElegir }: { directos: DirectoAlumno[]; ahora: Date; zona: string; onElegir: (d: DirectoAlumno) => void }) {
  const proximos = directos.filter((d) => ventana(d.inicio, d.duracion_min, ahora.getTime()) !== "terminado");
  if (!proximos.length) return <p className="vacio">No hay directos programados todavía.</p>;
  return (
    <div className="lista-dir">
      {proximos.map((d) => {
        const z = enZona(d.inicio, zona);
        return (
          <button key={d.id} type="button" className="fila-dir" style={{ "--c": color(d) } as CSSProperties} onClick={() => onElegir(d)}>
            <span className="cuando"><b>{z.hora}</b>{z.dia}</span>
            <span className="que"><strong>{d.titulo}</strong>{d.modulo ? <small>{d.modulo.codigo} · {d.modulo.titulo}</small> : d.host ? <small>con {d.host}</small> : null}</span>
            {d.tipo === "especial" && <span className="tipo morado">Especial</span>}
          </button>
        );
      })}
    </div>
  );
}

function Grabaciones({ directos, zona }: { directos: DirectoAlumno[]; zona: string }) {
  const [tipo, setTipo] = useState<"todas" | "semanal" | "especial">("todas");
  const [modulo, setModulo] = useState("");
  const todas = directos.filter((d) => d.grabacion).reverse();
  const modulos = [...new Map(todas.filter((d) => d.modulo).map((d) => [d.modulo!.codigo, d.modulo!])).values()];
  const vista = todas.filter((d) => (tipo === "todas" || d.tipo === tipo) && (!modulo || d.modulo?.codigo === modulo));
  return (
    <section className="grab-sec">
      <div className="titulo-sec">
        <div><span className="mono">B01 · Grabaciones</span><h2>Directos grabados</h2></div>
      </div>
      <div className="grab-filtros">
        <Chips etiqueta="Tipo de directo">
          <Chip activo={tipo === "todas"} contador={todas.length} onClick={() => setTipo("todas")}>Todas</Chip>
          <Chip activo={tipo === "semanal"} contador={todas.filter((d) => d.tipo === "semanal").length} onClick={() => setTipo("semanal")}>Semanales</Chip>
          <Chip activo={tipo === "especial"} contador={todas.filter((d) => d.tipo === "especial").length} onClick={() => setTipo("especial")}>Especiales</Chip>
        </Chips>
        {/* «Módulo ▾» como un chip más (maqueta): un select con la forma de .chip */}
        <select className="chip chip-modulo" value={modulo} onChange={(e) => setModulo(e.target.value)} aria-label="Filtrar por módulo" data-activo={modulo ? "" : undefined}>
          <option value="">Módulo ▾</option>
          {modulos.map((m) => <option key={m.codigo} value={m.codigo}>{m.codigo} · {m.titulo}</option>)}
        </select>
      </div>
      {vista.length ? (
        <div className="lista-grab">
          {vista.map((d) => {
            const z = enZona(d.inicio, zona);
            return (
              <article key={d.id} className="grab glass" style={{ "--c": color(d) } as CSSProperties}>
                <i><Icon nombre="video" /></i>
                <div>
                  <strong>{d.titulo}</strong>
                  <small>{z.dia}{d.modulo ? ` · ${d.modulo.codigo}` : ""}{d.tipo === "especial" ? " · Especial" : ""}</small>
                </div>
                <span className="tipo gris" title="El reproductor llega con Bunny (Fase C)">Vídeo pronto</span>
              </article>
            );
          })}
        </div>
      ) : <p className="vacio">Las grabaciones aparecen aquí después de cada sesión.</p>}
    </section>
  );
}

export function Calendario({ directos, config }: { directos: DirectoAlumno[]; config: ConfigDirectos }) {
  const ahora = useAhora();
  const zona = useZona();
  const [vista, setVista] = useState<"mes" | "lista">("mes");
  const [elegido, setElegido] = useState<DirectoAlumno | null>(null);
  const [unirme, setUnirme] = useState<DirectoAlumno | null>(null);
  if (!ahora || !zona) return <p className="cargando">Cargando calendario…</p>;

  const proximo = directos.find((d) => ventana(d.inicio, d.duracion_min, ahora.getTime()) !== "terminado") ?? null;
  // La hora de la serie en su zona: el primer directo de la serie de esta semana (ajustes), no el próximo directo,
  // que puede ser uno suelto a otra hora. Así también cuadra con el cambio de horario.
  const hoyNY = ahora.toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  const deLaSerie = serie(hoyNY, 1, config)[0];
  const horaLocal = deLaSerie ? enZona(deLaSerie.toISOString(), zona).hora : config.hora;

  return (
    <>
      <div className="cal-hero">
        {proximo ? <TarjetaDirecto d={proximo} ahora={ahora} zona={zona} onUnirme={() => setUnirme(proximo)} /> : (
          <section className="prox"><span className="mono">Próximo directo</span><h2>Todavía no hay directos programados</h2><p>El equipo los publica aquí. Te llega un aviso 1 hora antes.</p></section>
        )}
        <section className="semana-tipo glass">
          <span className="mono">Semana tipo</span>
          {config.dias.map((dia) => (
            <div className="dia-t" key={dia} title={`Todos los ${DIAS_LARGOS[dia]} · ${config.hora} en Nueva York`}>
              <b>{LETRA[dia]}</b>{config.titulo ?? "Directo"}<span>{horaLocal}</span>
            </div>
          ))}
          <p className="zona">Hora de tu zona: {zona}</p>
        </section>
      </div>

      <section className="mes glass">
        <div className="mes-cab">
          <h3>{vista === "mes" ? "Calendario" : "Próximos directos"}</h3>
          <div className="seg" role="group" aria-label="Vista">
            <button type="button" aria-pressed={vista === "mes"} onClick={() => setVista("mes")}>Mes</button>
            <button type="button" aria-pressed={vista === "lista"} onClick={() => setVista("lista")}>Lista</button>
          </div>
        </div>
        {vista === "mes" ? <Mes directos={directos} ahora={ahora} zona={zona} onElegir={setElegido} /> : <Lista directos={directos} ahora={ahora} zona={zona} onElegir={setElegido} />}
      </section>

      <Grabaciones directos={directos.filter((d) => ventana(d.inicio, d.duracion_min, ahora.getTime()) === "terminado")} zona={zona} />

      {elegido && (
        <Modal abierto onCerrar={() => setElegido(null)} etiquetadoPor="detalle-titulo">
          <div className="pop-unirme">
            <span className="mono">{elegido.tipo === "especial" ? "Sesión especial" : "Directo L · X · V"}</span>
            <h3 id="detalle-titulo">{elegido.titulo}</h3>
            <p>{enZona(elegido.inicio, zona).dia} · {enZona(elegido.inicio, zona).hora} · {elegido.duracion_min} minutos{elegido.host ? ` · con ${elegido.host}` : ""}</p>
            {elegido.descripcion && <p>{elegido.descripcion}</p>}
            <div className="fila-botones">
              {ventana(elegido.inicio, elegido.duracion_min, ahora.getTime()) === "abierta" && <button type="button" className="btn" onClick={() => { setUnirme(elegido); setElegido(null); }}>Unirme</button>}
              <a className="btn-sec" href={enlaceGoogle(elegido.titulo, elegido.inicio, elegido.duracion_min, elegido.descripcion ?? "")} target="_blank" rel="noopener noreferrer">Google Calendar</a>
            </div>
          </div>
        </Modal>
      )}
      {unirme && <Unirme key={unirme.id} d={unirme} abierto onCerrar={() => setUnirme(null)} />}
    </>
  );
}
