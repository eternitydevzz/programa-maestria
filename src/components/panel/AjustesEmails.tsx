"use client";
// Panel → Ajustes → Emails (plan §8.8; maqueta panel-gestion.html?tab=ajustes, sección «Emails»): la lista de los 23 con
// «Editar», el editor (asunto, título, texto y botón; vacío = el texto de siempre) con su vista previa, y los envíos con
// error. «Enviarme una prueba» manda la versión guardada al email del admin (Fase C, 1 nov).
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { enviarmePrueba, guardarTextosEmail, vistaPreviaEmail } from "@/lib/acciones/ajustes";
import type { FichaEmail } from "@/lib/correo/catalogo";

type Textos = { asunto?: string; titulo?: string; texto?: string; boton?: string };
type Props = { emails: FichaEmail[]; textos: Record<string, Textos>; errores: { tipo: number; para: string; error: string | null; fecha: string }[] };
const VACIO: Textos = { asunto: "", titulo: "", texto: "", boton: "" };

function Editor({ ficha, guardados, alCerrar }: { ficha: FichaEmail; guardados: Textos; alCerrar: () => void }) {
  const router = useRouter();
  const [t, setT] = useState<Textos>({ ...VACIO, ...guardados });
  const [vista, setVista] = useState<{ asunto: string; html: string } | null>(null);
  const [aviso, setAviso] = useState("");
  const [guardando, empezar] = useTransition();

  // Vista previa con los datos de ejemplo: 400 ms después de dejar de escribir
  useEffect(() => {
    const espera = setTimeout(async () => {
      const r = await vistaPreviaEmail(ficha.tipo, t);
      if (r.ok) setVista(r.datos);
      else setAviso(r.error.mensaje);
    }, 400);
    return () => clearTimeout(espera);
  }, [ficha.tipo, t]);

  const campo = (k: keyof Textos, etiqueta: string, max: number, filas?: number) => (
    <label className="campo">
      {etiqueta}
      {filas
        ? <textarea rows={filas} maxLength={max} value={t[k] ?? ""} placeholder="Vacío = el texto de siempre" onChange={(e) => setT((x) => ({ ...x, [k]: e.target.value }))} />
        : <input maxLength={max} value={t[k] ?? ""} placeholder="Vacío = el de siempre" onChange={(e) => setT((x) => ({ ...x, [k]: e.target.value }))} />}
    </label>
  );

  return (
    <section className="t glass editor-email" aria-label={`Editar el email ${ficha.tipo}`}>
      <span className="mono">{ficha.tipo} · {ficha.nombre}</span>
      <p className="nota">Puedes usar {ficha.variables.map((v) => `{${v}}`).join(", ")}. Párrafos separados por una línea en blanco. El enlace del botón no cambia.</p>
      {campo("asunto", "Asunto", 160)}
      {campo("titulo", "Título", 160)}
      {campo("texto", "Texto", 3000, 5)}
      {campo("boton", "Botón", 40)}
      <div className="fila-botones">
        <button type="button" className="btn" disabled={guardando} onClick={() => empezar(async () => {
          const r = await guardarTextosEmail(ficha.tipo, t);
          setAviso(r.ok ? "Guardado: se usa desde el próximo envío." : r.error.mensaje);
          if (r.ok) router.refresh();
        })}>Guardar</button>
        <button type="button" className="btn-sec" onClick={() => setT(VACIO)}>Volver al texto de siempre</button>
        <button type="button" className="btn-sec" disabled={guardando} title="Envía la versión guardada, con los datos de ejemplo" onClick={() => empezar(async () => {
          const r = await enviarmePrueba(ficha.tipo);
          setAviso(r.ok ? `Prueba enviada a ${r.datos.para} (versión guardada).` : r.error.mensaje);
          if (!r.ok) router.refresh();
        })}>Enviarme una prueba</button>
        <button type="button" className="btn-sec" onClick={alCerrar}>Cerrar</button>
      </div>
      {aviso && <p className="panel-aviso" role="status">{aviso}</p>}
      <span className="mono">Vista previa · datos de ejemplo</span>
      {vista && (
        <>
          <p className="asunto-previa"><b>Asunto:</b> {vista.asunto}</p>
          {/* sandbox vacío: el HTML del email no ejecuta nada ni navega */}
          <iframe className="previa-email" title={`Vista previa del email ${ficha.tipo}`} sandbox="" srcDoc={vista.html} />
        </>
      )}
    </section>
  );
}

export function AjustesEmails({ emails, textos, errores }: Props) {
  const [abierto, setAbierto] = useState<number | null>(null);
  const ficha = emails.find((e) => e.tipo === abierto) ?? null;
  return (
    <div className="dos-col">
      <section className="t glass">
        <span className="mono">Emails</span>
        <div className="lista-aj">
          {emails.map((e) => (
            <div key={e.tipo} className={`fila-aj${e.tipo === abierto ? " abierta" : ""}`}>
              <span>{e.tipo} · {e.nombre}{textos[String(e.tipo)] && <span className="tipo">Editado</span>}</span>
              {e.editable
                ? <button type="button" className="enlace-azul" onClick={() => setAbierto(e.tipo)}>Editar</button>
                : <small className="tenue">{e.tipo <= 2 ? "Supabase (plantilla del repo)" : "Llega con su fase"}</small>}
            </div>
          ))}
          <div className="fila-aj">Envíos con error<span className={`tipo ${errores.length ? "rojo" : "verde"}`}>{errores.length}</span></div>
        </div>
        {!!errores.length && (
          <div className="lista-p">
            {errores.map((x, i) => <div key={i}>{x.tipo} · {x.para}<small className="tenue">{x.error ?? ""}</small></div>)}
          </div>
        )}
      </section>
      {ficha ? <Editor key={ficha.tipo} ficha={ficha} guardados={textos[String(ficha.tipo)] ?? {}} alCerrar={() => setAbierto(null)} />
        : <section className="t glass"><span className="mono">Editar</span><p>Elige un email para cambiar sus textos y ver cómo queda.</p></section>}
    </div>
  );
}
