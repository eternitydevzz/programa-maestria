"use client";
// Panel → Ajustes (plan §8.8; maqueta panel-gestion.html?tab=ajustes: .lista-aj y .fila-aj): planes y pagos, puntos,
// directos y popup de subir de plan. Cada sección guarda por su lado y valida lo mismo que el servidor antes de enviar.
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { guardarAjustePanel } from "@/lib/acciones/ajustes-panel";
import { DIAS_SEMANA, MOTIVOS_PUNTOS, SECCIONES, type PopupSubirPlan, type Puntos, type Seccion } from "@/lib/panel/ajustes-panel";
import { OPCIONES, type OpcionPago } from "@/lib/pagos/precios";

const numero = (s: string) => (s.trim() === "" ? Number.NaN : Number(s.replace(",", ".")));
const valorNum = (n: number) => (Number.isNaN(n) ? "" : n);

// Una sección del formulario: valida en el cliente, guarda con la acción y enseña «Guardado ✓» o el error
function Bloque({ seccion, valores, titulo, nota, children }: { seccion: Seccion; valores: unknown; titulo: string; nota?: string; children: ReactNode }) {
  const router = useRouter();
  const [aviso, setAviso] = useState("");
  const [guardando, empezar] = useTransition();
  const guardar = (e: React.FormEvent) => {
    e.preventDefault();
    const x = SECCIONES[seccion].esquema.safeParse(valores);
    if (!x.success) return setAviso(x.error.issues[0]?.message ?? "Revisa los valores.");
    empezar(async () => {
      const r = await guardarAjustePanel(seccion, valores);
      setAviso(!r.ok ? r.error.mensaje : r.datos.cambiado ? "Guardado ✓" : "No había cambios.");
      if (r.ok) router.refresh();
    });
  };
  return (
    <form className="t glass aj-ia" onSubmit={guardar}>
      <span className="mono">{titulo}</span>
      {children}
      {nota && <p className="nota">{nota}</p>}
      <div className="fila-botones">
        <button type="submit" className="btn" disabled={guardando}>{guardando ? "Guardando…" : "Guardar"}</button>
        {aviso && <p className="panel-aviso" role="status">{aviso}</p>}
      </div>
    </form>
  );
}

export function AjustesPlanes({ precios, duracion }: { precios: { prueba: Record<string, string | null>; real: Record<string, string | null> }; duracion: number }) {
  const [meses, setMeses] = useState(duracion);
  return (
    <Bloque seccion="duracion" valores={meses} titulo="Planes y pagos" nota="Los IDs de precio de Stripe se rellenan en la Fase C, al conectar Stripe. Aquí solo se ven.">
      <div className="lista-aj">
        {(Object.keys(OPCIONES) as OpcionPago[]).map((k) => (
          <div key={k} className="fila-aj">{OPCIONES[k].nombre}
            <code className="aj-id" title="Modo real · modo prueba">{precios.real[k] ?? "—"} · {precios.prueba[k] ?? "—"}</code>
          </div>
        ))}
        <label className="fila-aj">Duración del completo (meses)
          <input type="number" inputMode="numeric" min={1} max={36} value={valorNum(meses)} onChange={(e) => setMeses(numero(e.target.value))} /></label>
      </div>
    </Bloque>
  );
}

export function AjustesPuntos({ inicial }: { inicial: Puntos }) {
  const [v, setV] = useState(inicial);
  return (
    <Bloque seccion="puntos" valores={v} titulo="Puntos" nota="Cuenta desde la siguiente acción del alumno; los puntos ya dados no cambian.">
      <div className="lista-aj">
        {MOTIVOS_PUNTOS.map((m) => (
          <label key={m.clave} className="fila-aj">{m.texto}
            <input type="number" inputMode="numeric" min={0} max={1000} value={valorNum(v[m.clave])} onChange={(e) => setV((x) => ({ ...x, [m.clave]: numero(e.target.value) }))} /></label>
        ))}
      </div>
    </Bloque>
  );
}

type Directos = { dias: number[]; hora: string; duracion_min: number; titulo?: string; enlace_sala: string | null };

export function AjustesDirectos({ inicial }: { inicial: Directos }) {
  const [v, setV] = useState({ dias: inicial.dias, hora: inicial.hora, duracion_min: inicial.duracion_min, titulo: inicial.titulo ?? "", enlace_sala: inicial.enlace_sala ?? "" });
  const alternar = (d: number) => setV((x) => ({ ...x, dias: x.dias.includes(d) ? x.dias.filter((y) => y !== d) : [...x.dias, d].sort((a, b) => a - b) }));
  return (
    <Bloque seccion="directos" valores={v} titulo="Directos" nota="La hora es de Nueva York. Se usa al crear la serie en Panel → Directos; el enlace, cuando una sesión no tiene el suyo.">
      <div className="lista-aj">
        <div className="fila-aj">Días
          <span className="aj-dias">
            {DIAS_SEMANA.map((n, d) => (
              <label key={n} className={v.dias.includes(d) ? "on" : ""}><input type="checkbox" checked={v.dias.includes(d)} onChange={() => alternar(d)} />{n}</label>
            ))}
          </span>
        </div>
        <label className="fila-aj">Hora
          <input type="time" value={v.hora} onChange={(e) => setV((x) => ({ ...x, hora: e.target.value }))} /></label>
        <label className="fila-aj">Duración (minutos)
          <input type="number" inputMode="numeric" min={15} max={300} value={valorNum(v.duracion_min)} onChange={(e) => setV((x) => ({ ...x, duracion_min: numero(e.target.value) }))} /></label>
        <label className="fila-aj">Título
          <input className="ancho" value={v.titulo} maxLength={80} onChange={(e) => setV((x) => ({ ...x, titulo: e.target.value }))} /></label>
        <label className="fila-aj">Enlace de la sala por defecto
          <input className="ancho" type="url" placeholder="https://… (vacío = sin sala)" value={v.enlace_sala} onChange={(e) => setV((x) => ({ ...x, enlace_sala: e.target.value }))} /></label>
      </div>
    </Bloque>
  );
}

export function AjustesPopup({ inicial }: { inicial: PopupSubirPlan }) {
  const [v, setV] = useState(inicial);
  const campo = (k: Exclude<keyof PopupSubirPlan, "extras">, texto: string, largo = false) => (
    <label className="fila-aj">{texto}
      {largo
        ? <textarea className="ancho" rows={2} value={v[k]} onChange={(e) => setV((x) => ({ ...x, [k]: e.target.value }))} />
        : <input className="ancho" value={v[k]} onChange={(e) => setV((x) => ({ ...x, [k]: e.target.value }))} />}
    </label>
  );
  const extra = (i: number, k: "titulo" | "detalle", valor: string) =>
    setV((x) => ({ ...x, extras: x.extras.map((e, j) => (j === i ? { ...e, [k]: valor } : e)) }));
  return (
    <Bloque seccion="popup" valores={v} titulo="Popup «subir de plan»" nota="Sale al tocar un candado del Club. «Esto» se cambia por lo que tocó el alumno (por ejemplo «Sistemas está en el programa completo»).">
      <span className="mono">Pieza 1280×720</span>
      <div className="lista-aj">
        {campo("etiqueta", "Etiqueta")}
        {campo("titulo", "Título")}
        {campo("titulo_negrita", "Título · parte en negrita")}
        {campo("texto", "Texto", true)}
        {v.extras.map((e, i) => (
          <div key={i} className="fila-aj">Extra {i + 1}
            <span className="aj-par">
              <input value={e.titulo} aria-label={`Extra ${i + 1}: título`} onChange={(ev) => extra(i, "titulo", ev.target.value)} />
              <input value={e.detalle} aria-label={`Extra ${i + 1}: detalle`} onChange={(ev) => extra(i, "detalle", ev.target.value)} />
            </span>
          </div>
        ))}
      </div>
      <span className="mono">Debajo de la pieza</span>
      <div className="lista-aj">
        {campo("titulo_candado", "Título (detrás de «Esto»)")}
        {campo("texto_candado", "Texto", true)}
        {campo("nota", "Nota de abajo")}
        {campo("agenda", "Enlace de «Agendar llamada»")}
      </div>
    </Bloque>
  );
}
