"use client";
// «Mis notas» v2 (maquetas/notas-v2a.html «Cuaderno», Cristian 2 dic): a la izquierda la lista (buscador, filtros y las
// notas libres y de cada clase); a la derecha la nota abierta, que se escribe y se guarda sola. En móvil, la lista y, al
// tocar una nota, la nota a pantalla completa con «← Notas».
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { borrarNotaLibre, crearNotaLibre, guardarNotaLibre } from "@/lib/acciones/notas";
import { guardarNota } from "@/lib/acciones/progreso";
import { coincide } from "@/components/ui/BuscadorSeccion";
import { agruparPorModulo } from "@/lib/contenido/notas";
import type { MiNota, NotaLibre } from "@/lib/datos/notas";

// En la zona del perfil (igual en el servidor y en el navegador: sin saltos al hidratar)
const fecha = (iso: string, zona: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", timeZone: zona });
const primera = (t: string) => t.split("\n").find((l) => l.trim()) ?? "";
type Abierta = { tipo: "libre" | "clase"; id: string };
type Valor = { titulo: string; texto: string };
type Estado = "" | "guardando" | "guardado" | "error";

// Se guarda 800 ms después de dejar de escribir; al cambiar de nota, salir o cerrar la pestaña, lo pendiente se guarda
function useAutoguardado(guardar: (v: Valor) => Promise<boolean>) {
  const [estado, setEstado] = useState<Estado>("");
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendiente = useRef<Valor | null>(null);
  const ref = useRef(guardar);
  useEffect(() => { ref.current = guardar; });
  const ya = async () => {
    const v = pendiente.current;
    pendiente.current = null;
    if (!v) return;
    setEstado("guardando");
    setEstado((await ref.current(v)) ? "guardado" : "error");
  };
  const cambiar = (v: Valor) => {
    pendiente.current = v;
    setEstado("");
    if (espera.current) clearTimeout(espera.current);
    espera.current = setTimeout(ya, 800);
  };
  useEffect(() => {
    const alSalir = () => {
      if (espera.current) clearTimeout(espera.current);
      const v = pendiente.current;
      pendiente.current = null;
      if (v) void ref.current(v);
    };
    addEventListener("pagehide", alSalir);
    return () => { removeEventListener("pagehide", alSalir); alSalir(); };
  }, []);
  return { estado, cambiar };
}

type PropsEditor = {
  inicial: Valor; libre: boolean; etiqueta: string; cuando: string; enlace?: { href: string; num: string };
  onCambio: (v: Valor) => void; onBorrar?: () => void; onVolver: () => void; guardar: (v: Valor) => Promise<boolean>;
};

function Editor({ inicial, libre, etiqueta, cuando, enlace, onCambio, onBorrar, onVolver, guardar }: PropsEditor) {
  const [v, setV] = useState(inicial);
  const { estado, cambiar } = useAutoguardado(guardar);
  const poner = (nuevo: Valor) => { setV(nuevo); onCambio(nuevo); cambiar(nuevo); };
  return (
    <>
      <button type="button" className="nv-volver" onClick={onVolver}><Icon nombre="izquierda" /> Notas</button>
      <div className="nv-ed-cab"><span className={`nv-etq${libre ? " libre" : ""}`}>{etiqueta}</span><span className="nv-fecha">{cuando}</span></div>
      {libre
        ? <input className="nv-ed-titulo" value={v.titulo} maxLength={120} placeholder="Título" aria-label="Título" onChange={(e) => poner({ ...v, titulo: e.target.value })} />
        : <h2 className="nv-ed-titulo">{v.titulo}</h2>}
      <textarea className="nv-ed-texto" value={v.texto} maxLength={20000} placeholder="Escribe aquí. Se guarda solo." aria-label="Texto de la nota"
        onChange={(e) => poner({ ...v, texto: e.target.value })} />
      <div className="nv-ed-pie">
        <span className={`nv-guardado${estado === "error" ? " mal" : ""}`} role="status">
          {estado === "guardando" ? "Guardando…" : estado === "guardado" ? "Guardado ✓" : estado === "error" ? "No se pudo guardar. Vuelve a intentarlo." : ""}
        </span>
        {onBorrar && <button type="button" className="nv-borrar" onClick={onBorrar}>Borrar nota</button>}
        {enlace && <Link className="btn-sec peque nv-ir" href={enlace.href}><Icon nombre="classroom" /> Ir a la clase {enlace.num}</Link>}
      </div>
    </>
  );
}

export function MisNotas({ notas: deEntrada, libres: libresEntrada, zona }: { notas: MiNota[]; libres: NotaLibre[]; zona: string }) {
  const [libres, setLibres] = useState(libresEntrada);
  const [notas, setNotas] = useState(deEntrada);
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState("todas");     // todas · libres · código de módulo
  const primeraAbierta = (l: NotaLibre[], c: MiNota[]): Abierta | null => (l[0] ? { tipo: "libre", id: l[0].id } : c[0] ? { tipo: "clase", id: c[0].claseId } : null);
  const [abierta, setAbierta] = useState<Abierta | null>(() => primeraAbierta(libresEntrada, deEntrada));
  const [enMovil, setEnMovil] = useState(false);     // móvil: la nota abierta a pantalla completa
  const [aviso, setAviso] = useState("");
  const [creando, setCreando] = useState(false);

  const modulos = agruparPorModulo(notas).map((g) => ({ ...g.modulo, n: g.notas.length }));
  const verLibres = filtro === "todas" || filtro === "libres" ? libres.filter((n) => coincide(`${n.titulo} ${n.texto}`, busca)) : [];
  const verClase = filtro === "libres" ? [] : agruparPorModulo(notas.filter((n) => (filtro === "todas" || n.modulo.codigo === filtro) && coincide(`${n.texto} ${n.clase.titulo} ${n.modulo.titulo}`, busca)));
  const libre = abierta?.tipo === "libre" ? libres.find((n) => n.id === abierta.id) : undefined;
  const deClase = abierta?.tipo === "clase" ? notas.find((n) => n.claseId === abierta.id) : undefined;

  const abrir = (a: Abierta) => { setAbierta(a); setEnMovil(true); setAviso(""); };
  const nueva = async () => {
    setCreando(true);
    const r = await crearNotaLibre();
    setCreando(false);
    if (!r.ok) return setAviso(r.error.mensaje);
    setLibres((l) => [{ id: r.datos.id, titulo: "", texto: "", actualizada: r.datos.actualizada }, ...l]);
    if (filtro !== "libres") setFiltro("todas");
    setBusca("");
    abrir({ tipo: "libre", id: r.datos.id });
  };
  const borrar = async (id: string) => {
    if (!confirm("¿Borrar esta nota? No se puede deshacer.")) return;
    const r = await borrarNotaLibre(id);
    if (!r.ok) return setAviso(r.error.mensaje);
    const resto = libres.filter((n) => n.id !== id);
    setLibres(resto);
    setAbierta(primeraAbierta(resto, notas));
    setEnMovil(false);
  };

  const chip = (id: string, etq: string, n: number) => (
    <button key={id} type="button" className="nv-chip" aria-pressed={filtro === id} onClick={() => setFiltro(id)}>{etq}<span>{n}</span></button>
  );
  const item = (a: Abierta, etq: string | null, titulo: string, texto: string, cuando: string) => (
    <button key={`${a.tipo}-${a.id}`} type="button" className="nv-item" aria-current={abierta?.tipo === a.tipo && abierta.id === a.id} onClick={() => abrir(a)}>
      {etq && <span className="nv-etq">{etq}</span>}
      <b>{titulo}</b>
      <p>{primera(texto) || "Vacía"}</p>
      <span className="nv-fecha">{fecha(cuando, zona)}</span>
    </button>
  );
  const nada = !libres.length && !notas.length;

  return (
    <div className={`nv${enMovil && abierta ? " nv-abierta" : ""}`}>
      <div className="nv-cab solido">
        <div><span className="mono">Mis notas</span><h1>Tu cuaderno</h1><p>Tus notas libres y lo que apuntas en cada clase, en un solo sitio.</p></div>
        <button type="button" className="btn nv-nueva" onClick={nueva} disabled={creando}>{creando ? "Creando…" : "+ Nueva nota"}</button>
      </div>
      {aviso && <p className="login-error" role="alert">{aviso}</p>}
      <div className="nv-zona">
        <aside className="nv-lista solido" aria-label="Tus notas">
          <label className="nv-buscar"><Icon nombre="buscar" /><input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar en tus notas" aria-label="Buscar en tus notas" /></label>
          <div className="nv-chips" role="group" aria-label="Filtrar notas">
            {chip("todas", "Todas", libres.length + notas.length)}
            {chip("libres", "Mis notas", libres.length)}
            {modulos.map((m) => chip(m.codigo, m.titulo, m.n))}
          </div>
          <div className="nv-items">
            {!!verLibres.length && <div className="nv-grupo mono">Mis notas</div>}
            {verLibres.map((n) => item({ tipo: "libre", id: n.id }, null, n.titulo || "Sin título", n.texto, n.actualizada))}
            {verClase.map((g) => [
              <div key={`g-${g.modulo.codigo}`} className="nv-grupo mono">{g.modulo.titulo}</div>,
              ...g.notas.map((n) => item({ tipo: "clase", id: n.claseId }, `Clase ${n.clase.num}`, n.clase.titulo, n.texto, n.actualizada)),
            ])}
            {!nada && !verLibres.length && !verClase.length && <p className="nv-fecha nv-sin">No hay notas con eso.</p>}
            {nada && <p className="nv-fecha nv-sin">Todavía no tienes notas. Crea una con «Nueva nota» o escribe en la pestaña «Mis notas» de cualquier clase.</p>}
          </div>
        </aside>
        <section className="nv-editor solido" aria-label="Nota abierta">
          {libre && (
            <Editor key={`l-${libre.id}`} libre inicial={{ titulo: libre.titulo, texto: libre.texto }} etiqueta="Nota libre" cuando={`Editada el ${fecha(libre.actualizada, zona)}`}
              onVolver={() => setEnMovil(false)} onBorrar={() => borrar(libre.id)}
              onCambio={(v) => setLibres((l) => l.map((n) => (n.id === libre.id ? { ...n, ...v } : n)))}
              guardar={async (v) => (await guardarNotaLibre({ id: libre.id, ...v })).ok} />
          )}
          {deClase && (
            <Editor key={`c-${deClase.claseId}`} libre={false} inicial={{ titulo: deClase.clase.titulo, texto: deClase.texto }}
              etiqueta={`${deClase.modulo.titulo} · Clase ${deClase.clase.num}`} cuando={`Editada el ${fecha(deClase.actualizada, zona)}`}
              enlace={{ href: `/classroom/${deClase.modulo.slug}/${deClase.clase.num}`, num: deClase.clase.num }}
              onVolver={() => setEnMovil(false)}
              onCambio={(v) => setNotas((l) => l.map((n) => (n.claseId === deClase.claseId ? { ...n, texto: v.texto } : n)))}
              guardar={async (v) => (await guardarNota(deClase.claseId, v.texto)).ok} />
          )}
          {!libre && !deClase && (
            <div className="nv-vacio">
              <Icon nombre="libro" />
              <h2>Tu cuaderno está vacío</h2>
              <p>Pulsa «Nueva nota» para apuntar lo que quieras. Lo que escribas en las clases también aparece aquí.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
