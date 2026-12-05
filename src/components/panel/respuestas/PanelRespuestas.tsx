"use client";
// Panel → Respuestas de Maestro (Fase 6 · A3a, plan §8.4 y §5.8). Sin maqueta propia (Cristian, 30 oct: con el estilo del
// panel de contenido): lista con buscador y filtros a la izquierda, editor a la derecha. Arriba, el % resuelto sin IA de
// los últimos 30 días. Pestaña «Borradores IA» con las faq[] de «Generar con IA».
import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { Chip, Chips } from "@/components/ui/Chips";
import { borrarRespuesta, guardarRespuesta } from "@/lib/acciones/maestro";
import { esquemaRespuesta } from "@/lib/maestro/maestro";

export type RespuestaPanel = {
  id: string; pregunta: string; variantes: string[]; respuesta: string; claseId: string | null; moduloId: string | null;
  origen: string; estado: string; usos: number; utilSi: number; utilNo: number;
};
type ModuloOpcion = { id: string; codigo: string; titulo: string; clases: { id: string; num: string; titulo: string }[] };
type Filtro = "todas" | "borradores_ia" | "muchos_no";

const ORIGEN: Record<string, string> = { equipo: "Equipo", ia_clase: "IA de la clase", preguntas_reales: "Preguntas reales" };
// «Con muchos 👎»: 3 o más, y más que 👍 (se marcan para revisarlas)
const muchosNo = (r: RespuestaPanel) => r.utilNo >= 3 && r.utilNo > r.utilSi;
const sinTildes = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

type Form = { pregunta: string; variantes: string; respuesta: string; claseId: string; publicada: boolean };
const aForm = (r: RespuestaPanel | null): Form => ({
  pregunta: r?.pregunta ?? "", variantes: r?.variantes.join("\n") ?? "", respuesta: r?.respuesta ?? "", claseId: r?.claseId ?? "", publicada: r?.estado === "publicada",
});

function Editor({ r, modulos, alGuardar, alBorrar }: {
  r: RespuestaPanel | null; modulos: ModuloOpcion[]; alGuardar: (r: RespuestaPanel) => void; alBorrar: (id: string) => void;
}) {
  const [f, setF] = useState<Form>(aForm(r));
  const [estado, setEstado] = useState<{ tipo: "" | "guardando" | "ok" | "error"; msg?: string }>({ tipo: "" });
  const [borrando, setBorrando] = useState(false);
  const poner = (c: Partial<Form>) => { setF((x) => ({ ...x, ...c })); setEstado({ tipo: "" }); };

  const guardar = async () => {
    const datos = { ...f, claseId: f.claseId || null };
    const v = esquemaRespuesta.safeParse(datos);
    if (!v.success) return setEstado({ tipo: "error", msg: v.error.issues[0]?.message });
    setEstado({ tipo: "guardando" });
    const res = await guardarRespuesta(r?.id ?? null, datos).catch(() => null);
    if (!res?.ok) return setEstado({ tipo: "error", msg: res?.error.mensaje ?? "Sin conexión. Prueba de nuevo." });
    const clase = modulos.flatMap((m) => m.clases.map((c) => ({ ...c, moduloId: m.id }))).find((c) => c.id === v.data.claseId);
    alGuardar({
      id: res.datos.id, pregunta: v.data.pregunta, variantes: v.data.variantes, respuesta: v.data.respuesta, claseId: v.data.claseId,
      moduloId: clase?.moduloId ?? null, origen: r?.origen ?? "equipo", estado: v.data.publicada ? "publicada" : "borrador",
      usos: r?.usos ?? 0, utilSi: r?.utilSi ?? 0, utilNo: r?.utilNo ?? 0,
    });
    setEstado({ tipo: "ok" });
  };
  const borrar = async () => {
    if (!r) return;
    const res = await borrarRespuesta(r.id).catch(() => null);
    if (!res?.ok) { setBorrando(false); return setEstado({ tipo: "error", msg: res?.error.mensaje ?? "Sin conexión. Prueba de nuevo." }); }
    alBorrar(r.id);
  };

  return (
    <section className="editor glass" aria-label={r ? "Editar respuesta" : "Nueva respuesta"}>
      <div>
        <span className="mono">{r ? `${ORIGEN[r.origen] ?? r.origen} · usada ${r.usos} ${r.usos === 1 ? "vez" : "veces"} · 👍 ${r.utilSi} · 👎 ${r.utilNo}` : "Nueva respuesta del equipo"}</span>
        <h2 className="titulo-ed">{r ? "Editar respuesta" : "Nueva respuesta"}</h2>
      </div>
      <div className="ed-campos">
        <label className="campo-ed">Pregunta<input value={f.pregunta} maxLength={300} onChange={(e) => poner({ pregunta: e.target.value })} /></label>
        <label className="campo-ed">Otras formas de preguntarlo
          <textarea rows={4} value={f.variantes} onChange={(e) => poner({ variantes: e.target.value })} />
          <span className="ayuda-ed">Una por línea. Ayudan a que Maestro la encuentre aunque el alumno lo diga con otras palabras.</span>
        </label>
        <label className="campo-ed">Respuesta
          <textarea rows={8} value={f.respuesta} maxLength={4000} onChange={(e) => poner({ respuesta: e.target.value })} />
          <span className="ayuda-ed">Escribe los módulos con su código (M04): en el chat salen como enlace.</span>
        </label>
        <label className="campo-ed">Clase
          <select value={f.claseId} onChange={(e) => poner({ claseId: e.target.value })}>
            <option value="">Sin clase (la ven todos los alumnos con acceso)</option>
            {modulos.filter((m) => m.clases.length).map((m) => (
              <optgroup key={m.id} label={`${m.codigo} · ${m.titulo}`}>
                {m.clases.map((c) => <option key={c.id} value={c.id}>{c.num} · {c.titulo}</option>)}
              </optgroup>
            ))}
          </select>
          <span className="ayuda-ed">Con clase, solo sale a quien tiene esa clase abierta (el Club no ve las «solo completo»).</span>
        </label>
        <label className="casilla">
          <input type="checkbox" checked={f.publicada} onChange={(e) => poner({ publicada: e.target.checked })} />
          <span><b>Publicada</b> · Maestro ya la usa para responder (en borrador no sale)</span>
        </label>
      </div>
      <div className="pie-ed">
        <span className="fila-botones">
          <button type="button" className="btn peque" disabled={estado.tipo === "guardando"} onClick={guardar}>{estado.tipo === "guardando" ? "Guardando…" : "Guardar"}</button>
          {estado.tipo === "ok" && <span className="tipo verde" role="status">Guardado ✓</span>}
          {estado.tipo === "error" && <span className="tipo rojo" role="alert">{estado.msg}</span>}
        </span>
        {r && (borrando ? (
          <span className="fila-botones">
            <button type="button" className="btn peque" onClick={borrar}>Sí, borrar</button>
            <button type="button" className="btn-sec peque" onClick={() => setBorrando(false)}>No</button>
          </span>
        ) : <button type="button" className="btn-sec peque" onClick={() => setBorrando(true)}>Borrar</button>)}
      </div>
    </section>
  );
}

export function PanelRespuestas({ inicial, modulos, sinIA, preguntas30 }: { inicial: RespuestaPanel[]; modulos: ModuloOpcion[]; sinIA: number | null; preguntas30: number }) {
  const [lista, setLista] = useState(inicial);
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [busca, setBusca] = useState("");
  const [modulo, setModulo] = useState("");
  const [elegida, setElegida] = useState<string | "nueva" | null>(null);
  const codigo = useMemo(() => new Map(modulos.map((m) => [m.id, m.codigo])), [modulos]);

  const cuenta = { todas: lista.length, borradores_ia: lista.filter((r) => r.origen === "ia_clase" && r.estado === "borrador").length, muchos_no: lista.filter(muchosNo).length };
  const q = sinTildes(busca.trim());
  const vista = lista.filter((r) =>
    (filtro === "todas" || (filtro === "borradores_ia" ? r.origen === "ia_clase" && r.estado === "borrador" : muchosNo(r)))
    && (!modulo || r.moduloId === modulo)
    && (!q || sinTildes(`${r.pregunta} ${r.variantes.join(" ")} ${r.respuesta}`).includes(q)));
  const actual = elegida && elegida !== "nueva" ? lista.find((r) => r.id === elegida) ?? null : null;

  const falta = sinIA === null ? null : Math.max(0, 90 - sinIA);

  return (
    <div className="pcont presp">
      {/* Rebranding (Cristian, 5 dic; maqueta panel-respuestas-v2.html): portada, medidor del % sin IA con el objetivo del
          90 %, buscador y módulo en una fila, y la lista en tarjetas con usos y la barra 👍/👎. Al elegir una, el editor al lado */}
      <section className="pd-lienzo portada-d pd-entra con-derecha">
        <div className="pd-aurora" aria-hidden="true"><i /><i /><i /></div><div className="pd-rejilla" aria-hidden="true" />
        <div className="pdd-texto">
          <span className="pd-etiqueta">Panel</span>
          <h1 className="pd-titular">Respuestas de Maestro</h1>
          <p className="pd-sub">Maestro responde primero con estas (no gastan usos de IA). Si ninguna se parece, busca en las clases y en la Biblioteca; si tampoco encuentra nada, usa la IA.</p>
        </div>
        <div className="pdd-derecha"><button type="button" className="btn" onClick={() => setElegida("nueva")}>+ Nueva respuesta</button></div>
      </section>

      <section className="rp-medidor" aria-label="Preguntas resueltas sin IA en los últimos 30 días">
        <b>{sinIA === null ? "—" : `${sinIA} %`}</b>
        <div>
          <div className="rp-barra"><i style={{ width: `${sinIA ?? 0}%` }} /><span className="rp-meta" style={{ left: "90%" }}>objetivo 90 %</span></div>
          <p>{sinIA === null ? "Todavía no hay preguntas en los últimos 30 días."
            : `De las ${preguntas30} preguntas de los últimos 30 días, se respondieron sin IA el ${sinIA} %.${falta ? ` Faltan ${falta} puntos para el objetivo.` : " Objetivo cumplido."}`}</p>
        </div>
      </section>

      <div className="rp-barra-busca">
        <label className="buscar"><Icon nombre="buscar" /><input type="search" value={busca} placeholder="Buscar una pregunta" aria-label="Buscar respuestas" onChange={(e) => setBusca(e.target.value)} /></label>
        <select value={modulo} aria-label="Módulo" onChange={(e) => setModulo(e.target.value)}>
          <option value="">Todos los módulos</option>
          {modulos.map((m) => <option key={m.id} value={m.id}>{m.codigo} · {m.titulo}</option>)}
        </select>
      </div>
      <Chips etiqueta="Filtrar respuestas">
        <Chip activo={filtro === "todas"} contador={cuenta.todas} onClick={() => setFiltro("todas")}>Todas</Chip>
        <Chip activo={filtro === "borradores_ia"} contador={cuenta.borradores_ia} onClick={() => setFiltro("borradores_ia")}>Borradores IA</Chip>
        <Chip activo={filtro === "muchos_no"} contador={cuenta.muchos_no} onClick={() => setFiltro("muchos_no")}>Con muchos 👎</Chip>
      </Chips>

      <div className={elegida ? "dos-col rp-dos" : undefined}>
        <ul className="rp-lista">
          {!vista.length && <li className="ayuda-ed">{lista.length ? "Ninguna respuesta con estos filtros." : "Todavía no hay respuestas. Crea la primera o genera las de una clase con «Generar con IA»."}</li>}
          {vista.map((r) => {
            const votos = r.utilSi + r.utilNo;
            return (
              <li key={r.id}>
                <button type="button" className={`rp-fila${elegida === r.id ? " si" : ""}${muchosNo(r) ? " mal" : ""}`} onClick={() => setElegida(r.id)} aria-pressed={elegida === r.id}>
                  <span className="rp-txt">
                    <b>{r.pregunta}</b>
                    <span className="rp-meta-fila">
                      <span className={`tipo ${r.estado === "publicada" ? "verde" : "naranja"}`}>{r.estado === "publicada" ? "Publicada" : "Borrador IA"}</span>
                      {[r.moduloId && codigo.get(r.moduloId), ORIGEN[r.origen] ?? r.origen, `usada ${r.usos} ${r.usos === 1 ? "vez" : "veces"}`].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <span className="rp-votos">
                    <small>{votos ? `👍 ${r.utilSi} · 👎 ${r.utilNo}` : "sin votos"}</small>
                    <span className="rp-ratio" aria-hidden="true">{votos > 0 && <><i className="si" style={{ flex: r.utilSi }} /><i className="no" style={{ flex: r.utilNo }} /></>}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {elegida && (
          <div className="pc-ajustes">
            <Editor key={elegida} r={actual} modulos={modulos}
              alGuardar={(n) => { setLista((l) => (l.some((x) => x.id === n.id) ? l.map((x) => (x.id === n.id ? n : x)) : [n, ...l])); setElegida(n.id); }}
              alBorrar={(id) => { setLista((l) => l.filter((x) => x.id !== id)); setElegida(null); }} />
            <button type="button" className="btn-sec peque rp-cerrar" onClick={() => setElegida(null)}>Cerrar el editor</button>
          </div>
        )}
      </div>
    </div>
  );
}
