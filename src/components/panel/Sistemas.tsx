"use client";
// Panel → Sistemas (plan §8.6e, maqueta panel-gestion.html?tab=sistemas): la lista con su orden (↑ ↓, sirve también en
// móvil), estado y «Nuevo sistema»; el editor con los datos y la guía por pasos (título, por qué, lo que haces tú, prompt
// para Claude Code, qué verás y aviso). Lo mismo sale en el módulo Maestria Systems y en la sección Sistemas.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { guardarSistema, ordenarSistemas, publicarSistema } from "@/lib/acciones/sistemas";
import { aId, type SistemaEditable } from "@/lib/sistemas/guia";

export type FilaSistemaPanel = Omit<SistemaEditable, "guia"> & {
  id: string; estado: string; orden: number; aperturas?: number;
  guia: { resumen?: string; pasos?: SistemaEditable["guia"]["pasos"]; siFalla?: string; reglas?: string[] };
};
type Paso = SistemaEditable["guia"]["pasos"][number];

const VACIO: FilaSistemaPanel = {
  id: "", estado: "borrador", orden: 0, slug: "", titulo: "", resumen: "", nivel: "Intermedio", plataforma: "", tiempo_instalacion: "", stack: [], repo_nombre: "",
  guia: { resumen: "", pasos: [], siFalla: "", reglas: [] },
};

function Editor({ s, alCerrar }: { s: FilaSistemaPanel; alCerrar: () => void }) {
  const router = useRouter();
  const [f, setF] = useState(() => ({ ...s, stackTexto: s.stack.join(", "), reglasTexto: (s.guia.reglas ?? []).join("\n") }));
  const [pasos, setPasos] = useState<Paso[]>(s.guia.pasos ?? []);
  const [aviso, setAviso] = useState("");
  const [guardando, empezar] = useTransition();
  const campo = (k: "titulo" | "slug" | "plataforma" | "tiempo_instalacion" | "repo_nombre", etq: string, max = 100) => (
    <label className="campo">{etq}<input value={f[k]} maxLength={max} onChange={(e) => setF((x) => ({ ...x, [k]: e.target.value }))} /></label>
  );
  const cambiarPaso = (i: number, k: keyof Paso, v: string) => setPasos((p) => p.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const mover = (i: number, d: number) => setPasos((p) => { const q = [...p]; const [x] = q.splice(i, 1); q.splice(i + d, 0, x); return q; });

  const guardar = () => empezar(async () => {
    setAviso("");
    const r = await guardarSistema({
      id: s.id || null, slug: f.slug, titulo: f.titulo, resumen: f.resumen, nivel: f.nivel, plataforma: f.plataforma, tiempo_instalacion: f.tiempo_instalacion,
      stack: f.stackTexto.split(",").map((x) => x.trim()).filter(Boolean), repo_nombre: f.repo_nombre,
      guia: { resumen: f.guia.resumen ?? "", pasos: pasos.map((p) => ({ ...p, id: p.id || aId(p.h) })), siFalla: f.guia.siFalla ?? "", reglas: f.reglasTexto.split("\n").map((x) => x.trim()).filter(Boolean) },
    });
    setAviso(r.ok ? "Guardado ✓" : r.error.mensaje);
    if (r.ok) router.refresh();
  });

  return (
    <section className="t glass editor-sistema" aria-label={`Editar ${s.titulo || "sistema nuevo"}`}>
      <span className="mono">{s.id ? `Editar · ${s.titulo}` : "Nuevo sistema"}</span>
      <div className="campos-directo">
        {campo("titulo", "Título", 80)}
        {campo("slug", "Slug (va en la URL)", 60)}
        <label className="campo">Nivel<select value={f.nivel} onChange={(e) => setF((x) => ({ ...x, nivel: e.target.value as FilaSistemaPanel["nivel"] }))}><option>Inicial</option><option>Intermedio</option><option>Avanzado</option></select></label>
        {campo("plataforma", "Plataforma", 80)}
        {campo("tiempo_instalacion", "Tiempo de instalación", 40)}
        {campo("repo_nombre", "Repo de GitHub (nombre)", 100)}
      </div>
      <label className="campo">Stack <small>(separado por comas)</small><input value={f.stackTexto} onChange={(e) => setF((x) => ({ ...x, stackTexto: e.target.value }))} /></label>
      <label className="campo">Resumen (tarjeta)<textarea rows={2} maxLength={600} value={f.resumen} onChange={(e) => setF((x) => ({ ...x, resumen: e.target.value }))} /></label>
      <label className="campo">En corto (guía) <small>(admite &lt;b&gt;, &lt;code&gt; y enlaces https)</small><textarea rows={3} maxLength={1500} value={f.guia.resumen ?? ""} onChange={(e) => setF((x) => ({ ...x, guia: { ...x.guia, resumen: e.target.value } }))} /></label>

      <span className="mono">Pasos · {pasos.length}</span>
      <div className="pasos-editor">
        {pasos.map((p, i) => (
          <div key={i} className="paso-ed">
            <div className="paso-cab">
              <b>{i + 1}.</b>
              <input value={p.h} placeholder="Título del paso" maxLength={140} onChange={(e) => cambiarPaso(i, "h", e.target.value)} aria-label={`Título del paso ${i + 1}`} />
              <button type="button" className="redondo" aria-label="Subir" disabled={i === 0} onClick={() => mover(i, -1)}>↑</button>
              <button type="button" className="redondo" aria-label="Bajar" disabled={i === pasos.length - 1} onClick={() => mover(i, 1)}>↓</button>
              <button type="button" className="enlace-rojo" onClick={() => window.confirm("¿Quitar este paso?") && setPasos((x) => x.filter((_, j) => j !== i))}>Quitar</button>
            </div>
            <label className="campo">Por qué<textarea rows={2} value={p.porque} maxLength={800} onChange={(e) => cambiarPaso(i, "porque", e.target.value)} /></label>
            <label className="campo">Lo que haces tú <small>(opcional)</small><textarea rows={2} value={p.tu ?? ""} maxLength={800} onChange={(e) => cambiarPaso(i, "tu", e.target.value)} /></label>
            <label className="campo">Prompt para Claude Code <small>({"{{REPO}}"}, {"{{NOMBRE}}"}, {"{{CARPETA}}"} y [ASÍ] para los huecos)</small><textarea className="mono-ed" rows={4} value={p.prompt} maxLength={6000} onChange={(e) => cambiarPaso(i, "prompt", e.target.value)} /></label>
            <div className="dos-campos">
              <label className="campo">Qué verás <small>(opcional)</small><textarea rows={2} value={p.veras ?? ""} maxLength={800} onChange={(e) => cambiarPaso(i, "veras", e.target.value)} /></label>
              <label className="campo">Aviso <small>(opcional)</small><textarea rows={2} value={p.aviso ?? ""} maxLength={800} onChange={(e) => cambiarPaso(i, "aviso", e.target.value)} /></label>
            </div>
          </div>
        ))}
        <button type="button" className="btn-sec" onClick={() => setPasos((p) => [...p, { id: "", h: "", porque: "", prompt: "" }])}>+ Añadir paso</button>
      </div>
      <label className="campo">Si algo falla<textarea rows={2} maxLength={1500} value={f.guia.siFalla ?? ""} onChange={(e) => setF((x) => ({ ...x, guia: { ...x.guia, siFalla: e.target.value } }))} /></label>
      <label className="campo">Reglas de oro <small>(una por línea)</small><textarea rows={3} value={f.reglasTexto} onChange={(e) => setF((x) => ({ ...x, reglasTexto: e.target.value }))} /></label>
      <div className="fila-botones">
        <button type="button" className="btn" disabled={guardando} onClick={guardar}>{guardando ? "Guardando…" : "Guardar"}</button>
        {s.id && s.estado === "publicada" && <Link className="btn-sec" href={`/sistemas/${s.slug}`} target="_blank">Ver como alumno →</Link>}
        <button type="button" className="btn-sec" onClick={alCerrar}>Cerrar</button>
      </div>
      {aviso && <p className="panel-aviso" role="status">{aviso}</p>}
    </section>
  );
}

export function Sistemas({ lista }: { lista: FilaSistemaPanel[] }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState<FilaSistemaPanel | null>(null);
  const [aviso, setAviso] = useState("");
  const [haciendo, empezar] = useTransition();
  const mover = (i: number, d: number) => empezar(async () => {
    const ids = lista.map((s) => s.id);
    const [x] = ids.splice(i, 1);
    ids.splice(i + d, 0, x);
    const r = await ordenarSistemas(ids);
    setAviso(r.ok ? "Orden guardado ✓" : r.error.mensaje);
    router.refresh();
  });
  const publicar = (s: FilaSistemaPanel) => empezar(async () => {
    const r = await publicarSistema(s.id, s.estado !== "publicada");
    setAviso(r.ok ? (s.estado === "publicada" ? `${s.titulo} pasa a borrador.` : `${s.titulo} publicado.`) : r.error.mensaje);
    router.refresh();
  });

  return (
    <>
      <div className="barra-alta izquierda"><button type="button" className="btn" onClick={() => setAbierto(VACIO)}>Nuevo sistema</button></div>
      {/* Rebranding (Cristian, 5 dic; maqueta panel-sistemas-v2.html): tarjetas en orden con número, nivel en barras,
          resumen, stack, estado, aperturas del repo y ↑↓. Al abrir uno, el editor sale al lado */}
      <div className={abierto ? "dos-col sistemas-col" : undefined}>
        <ol className="ss-rejilla">
          {lista.map((s, i) => {
            const barras = s.nivel === "Avanzado" ? 3 : s.nivel === "Intermedio" ? 2 : 1;
            return (
              <li key={s.id} className={`ss-tarjeta${abierto?.id === s.id ? " si" : ""}`}>
                <div className="ss-arriba">
                  <span className="mono">{String(i + 1).padStart(2, "0")}</span>
                  <span className="ss-nivel" aria-label={`Nivel ${s.nivel}`}><span className="ss-barras" aria-hidden="true">{[1, 2, 3].map((n) => <i key={n} className={n <= barras ? "on" : undefined} />)}</span>{s.nivel}</span>
                </div>
                <button type="button" className="ss-titulo" onClick={() => setAbierto(s)}>{s.titulo}</button>
                <p className="ss-resumen">{s.resumen}</p>
                {s.stack.length > 0 && <div className="ss-stack">{s.stack.map((t) => <span key={t}>{t}</span>)}</div>}
                <small className="tenue">{(s.guia.pasos ?? []).length} pasos · {s.repo_nombre}{s.estado === "publicada" ? ` · repo abierto ${s.aperturas ?? 0} ${s.aperturas === 1 ? "vez" : "veces"}` : ""}</small>
                <div className="ss-pie">
                  <span className={`tipo ${s.estado === "publicada" ? "verde" : "gris"}`}>{s.estado === "publicada" ? "Publicado" : "Borrador"}</span>
                  <button type="button" className="enlace-azul" disabled={haciendo} onClick={() => publicar(s)}>{s.estado === "publicada" ? "Pasar a borrador" : "Publicar"}</button>
                  <span className="orden">
                    <button type="button" className="redondo" aria-label={`Subir ${s.titulo}`} disabled={haciendo || i === 0} onClick={() => mover(i, -1)}>↑</button>
                    <button type="button" className="redondo" aria-label={`Bajar ${s.titulo}`} disabled={haciendo || i === lista.length - 1} onClick={() => mover(i, 1)}>↓</button>
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
        {abierto && <Editor key={abierto.id || "nuevo"} s={abierto} alCerrar={() => setAbierto(null)} />}
      </div>
      {aviso && <p className="panel-aviso" role="status">{aviso}</p>}
    </>
  );
}
