"use client";
// Calendario de directos (lunes, miércoles y viernes a las 7 pm) con cuenta atrás y vista de mes.
// La fecha sale del navegador; en el servidor se pinta un hueco hasta que llega.
import Link from "next/link";
import { useState, useSyncExternalStore, type CSSProperties } from "react";
import { Icon } from "@/components/Icon";
import { DIRECTOS, HORA_DIRECTO, type Directo } from "@/lib/demo";

const DURACION_MIN = 60;
const DIAS_SEMANA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const directoDel = (fecha: Date): Directo | undefined => DIRECTOS.find((d) => d.dia === fecha.getDay());

function inicioDirecto(fecha: Date): Date {
  const f = new Date(fecha);
  f.setHours(HORA_DIRECTO, 0, 0, 0);
  return f;
}

// Próxima sesión (o la que está en vivo ahora mismo)
function proximo(ahora: Date): { fecha: Date; directo: Directo; enVivo: boolean } {
  for (let d = 0; d < 8; d++) {
    const dia = new Date(ahora);
    dia.setDate(ahora.getDate() + d);
    const directo = directoDel(dia);
    if (!directo) continue;
    const inicio = inicioDirecto(dia);
    const fin = inicio.getTime() + DURACION_MIN * 60_000;
    if (ahora.getTime() < fin) return { fecha: inicio, directo, enVivo: ahora >= inicio };
  }
  throw new Error("Sin directos configurados");
}

// Reloj del navegador: null en el servidor, luego se actualiza cada segundo.
// La instantánea se guarda por segundo para que React reciba siempre el mismo objeto entre avisos.
let reloj: { segundo: number; fecha: Date } = { segundo: -1, fecha: new Date(0) };
function leerReloj(): Date {
  const segundo = Math.floor(Date.now() / 1000);
  if (segundo !== reloj.segundo) reloj = { segundo, fecha: new Date(segundo * 1000) };
  return reloj.fecha;
}
function suscribirReloj(aviso: () => void) {
  const id = setInterval(aviso, 1000);
  return () => clearInterval(id);
}
const useAhora = (): Date | null => useSyncExternalStore(suscribirReloj, leerReloj, () => null);

const fechaLarga = (f: Date) => f.toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" });

function enlaceGoogle(fecha: Date, d: Directo): string {
  const dos = (n: number) => String(n).padStart(2, "0");
  const fmt = (f: Date) => `${f.getFullYear()}${dos(f.getMonth() + 1)}${dos(f.getDate())}T${dos(f.getHours())}${dos(f.getMinutes())}00`;
  const fin = new Date(fecha.getTime() + DURACION_MIN * 60_000);
  const q = new URLSearchParams({ action: "TEMPLATE", text: `Directo Maestria · ${d.titulo}`, dates: `${fmt(fecha)}/${fmt(fin)}`, details: d.descripcion });
  return `https://calendar.google.com/calendar/render?${q}`;
}

function Cuenta({ hasta, ahora }: { hasta: Date; ahora: Date }) {
  const s = Math.max(0, Math.floor((hasta.getTime() - ahora.getTime()) / 1000));
  const partes = [
    ["días", Math.floor(s / 86400)],
    ["horas", Math.floor((s % 86400) / 3600)],
    ["min", Math.floor((s % 3600) / 60)],
    ["seg", s % 60],
  ] as const;
  return (
    <div className="cuenta">
      {partes.map(([etq, v]) => (
        <div key={etq}>
          <b>{String(v).padStart(2, "0")}</b>
          <span>{etq}</span>
        </div>
      ))}
    </div>
  );
}

type Estado = "proximo" | "vivo" | "programado" | "pasado";
const ETIQUETAS: Record<Estado, string> = {
  proximo: "Próximo directo",
  vivo: "En vivo ahora",
  programado: "Directo programado",
  pasado: "Directo finalizado",
};

function TarjetaDirecto({ fecha, directo, estado, ahora }: { fecha: Date; directo: Directo; estado: Estado; ahora?: Date }) {
  const enVivo = estado === "vivo";
  return (
    <section className="prox" style={{ "--c": directo.color } as CSSProperties}>
      <span className="mono">
        {estado !== "pasado" && <i className="punto-vivo" />}
        {ETIQUETAS[estado]} · {directo.tema}
      </span>
      <h2>{directo.titulo}</h2>
      <p>
        {fechaLarga(fecha)} · 7:00 PM. {directo.descripcion}
      </p>
      {ahora && estado === "proximo" && <Cuenta hasta={fecha} ahora={ahora} />}
      {estado !== "pasado" && (
        <div className="acciones">
          <button type="button" className="btn" title="El enlace a la sala se activa 10 minutos antes">
            <Icon nombre="video" /> {enVivo ? "Entrar al directo" : "Unirme al directo"}
          </button>
          <a className="btn-sec" href={enlaceGoogle(fecha, directo)} target="_blank" rel="noopener noreferrer">
            <Icon nombre="calendario" /> Añadir a Google Calendar
          </a>
        </div>
      )}
    </section>
  );
}

function Mes({ ahora, onElegir }: { ahora: Date; onElegir: (f: Date) => void }) {
  const [desfase, setDesfase] = useState(0);
  const primero = new Date(ahora.getFullYear(), ahora.getMonth() + desfase, 1);
  const inicio = new Date(primero);
  inicio.setDate(1 - ((primero.getDay() + 6) % 7)); // la semana empieza en lunes
  const dias = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(inicio);
    d.setDate(inicio.getDate() + i);
    return d;
  });
  const hoy = ahora.toDateString();
  const nombreMes = primero.toLocaleDateString("es", { month: "long" });
  const titulo = `${nombreMes.charAt(0).toUpperCase()}${nombreMes.slice(1)} ${primero.getFullYear()}`;

  return (
    <section className="mes glass">
      <div className="mes-cab">
        <h3>{titulo}</h3>
        <div>
          <button type="button" className="redondo" aria-label="Mes anterior" onClick={() => setDesfase(desfase - 1)}>
            <Icon nombre="izquierda" />
          </button>
          <button type="button" className="btn-sec" onClick={() => setDesfase(0)}>
            Hoy
          </button>
          <button type="button" className="redondo" aria-label="Mes siguiente" onClick={() => setDesfase(desfase + 1)}>
            <Icon nombre="derecha" />
          </button>
        </div>
      </div>
      <div className="mes-grid">
        {DIAS_SEMANA.map((d) => (
          <span className="dsem" key={d}>
            {d}
          </span>
        ))}
        {dias.map((d) => {
          const directo = directoDel(d);
          const clase = `dia${d.getMonth() !== primero.getMonth() ? " fuera" : ""}${d.toDateString() === hoy ? " hoy" : ""}`;
          return (
            <div className={clase} key={d.toISOString()}>
              <b>{d.getDate()}</b>
              {directo && (
                <button type="button" className="evento" style={{ "--c": directo.color } as CSSProperties} onClick={() => onElegir(inicioDirecto(d))}>
                  <small>7:00 PM</small>
                  {directo.titulo}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Detalle({ fecha, ahora, onCerrar }: { fecha: Date; ahora: Date; onCerrar: () => void }) {
  const directo = directoDel(fecha);
  if (!directo) return null;
  const fin = fecha.getTime() + DURACION_MIN * 60_000;
  const estado: Estado = ahora.getTime() > fin ? "pasado" : ahora >= fecha ? "vivo" : "programado";
  return (
    <div className="modal-fondo" onClick={onCerrar} role="dialog" aria-modal="true" aria-label={directo.titulo}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <TarjetaDirecto fecha={fecha} directo={directo} estado={estado} />
        <div className="modal-cuerpo">
          <span className="fila">
            <Icon nombre="calendario" /> {fechaLarga(fecha)}
          </span>
          <span className="fila">
            <Icon nombre="reloj" /> 7:00 PM · {DURACION_MIN} minutos
          </span>
          <span className="fila">
            <Icon nombre="video" /> Sala de directos Maestria
          </span>
          <div className="acciones">
            <button type="button" className="btn-sec" onClick={onCerrar}>
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Calendario() {
  const ahora = useAhora();
  const [elegido, setElegido] = useState<Date | null>(null);
  if (!ahora) return <p className="cargando">Cargando calendario…</p>;
  const p = proximo(ahora);

  return (
    <>
      <div className="cal-hero">
        <TarjetaDirecto fecha={p.fecha} directo={p.directo} estado={p.enVivo ? "vivo" : "proximo"} ahora={ahora} />
        <section className="semana-tipo glass">
          <span className="mono">Cada semana · 7:00 PM</span>
          {DIRECTOS.map((d) => (
            <div className="tipo-dia" key={d.dia} style={{ "--c": d.color } as CSSProperties}>
              <i>{DIAS_SEMANA[(d.dia + 6) % 7].toUpperCase()}</i>
              <div>
                <strong>{d.titulo}</strong>
                <small>{d.tema} · en directo con el equipo</small>
              </div>
            </div>
          ))}
        </section>
      </div>
      <Mes ahora={ahora} onElegir={setElegido} />
      <section className="grabaciones glass">
        <i>
          <Icon nombre="video" />
        </i>
        <div>
          <strong>Grabaciones · B01 Acompañamiento en vivo</strong>
          <p>Las grabaciones aparecen aquí después de cada sesión.</p>
        </div>
      </section>
      {elegido && <Detalle fecha={elegido} ahora={ahora} onCerrar={() => setElegido(null)} />}
    </>
  );
}

// Versión pequeña para el lateral de la comunidad
export function ProximoMini() {
  const ahora = useAhora();
  if (!ahora) return <small>Cargando…</small>;
  const p = proximo(ahora);
  return (
    <>
      <small>
        <i className="punto-vivo" />
        {p.enVivo ? "En vivo ahora" : `${fechaLarga(p.fecha)} · 7:00 PM`}
      </small>
      <strong>{p.directo.titulo}</strong>
      <Link href="/calendario" className="btn-sec">
        <Icon nombre="calendario" /> Ver calendario
      </Link>
    </>
  );
}
