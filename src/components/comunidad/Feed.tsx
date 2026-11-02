"use client";
// Comunidad «premium» (maqueta comunidad-d.html, elegida por Cristian el 2 nov): portada azul noche fina con historias y la
// cinta de actividad, canales a la izquierda, el muro en el centro (el anuncio como cartel, la pregunta como bocadillo con
// enlace a Maestro) y el lateral a la derecha. Comunidad real (Jose, 3 nov): publicar, comentar, «me gusta», borrar y fijar
// se guardan en la base de datos; las publicaciones de demo siguen debajo, de momento, sin comentarios.
// Sin el acceso a «Directos»: el Calendario está oculto por ahora (Jose, 3 nov).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { alternarMeGusta, borrarComentario, borrarPublicacion, comentar, fijarPublicacion, publicar } from "@/lib/acciones/comunidad";
import { CATEGORIAS_ALUMNO, type PublicacionVista } from "@/lib/comunidad/comunidad";
import { CATEGORIAS, type Autor, type Categoria } from "@/lib/demo";
import type { Resultado } from "@/lib/validacion";

type NombreIcono = Parameters<typeof Icon>[0]["nombre"];
const ICONO: Record<Categoria, NombreIcono> = { Anuncios: "megafono", Entregables: "check", Preguntas: "pregunta", Victorias: "trofeo", General: "comunidad" };
// Lo que dice la cinta de actividad de cada tipo de publicación
const VERBO: Record<Categoria, string> = { Anuncios: "anunció", Entregables: "subió su entregable:", Preguntas: "preguntó", Victorias: "compartió una victoria:", General: "publicó" };
const EN_SINGULAR: Record<Categoria, string> = { Anuncios: "Anuncio", Entregables: "Entregable", Preguntas: "Pregunta", Victorias: "Victoria", General: "General" };
// Solo azules de la marca (Cristian, 2 nov): el color del avatar sale del nombre, no del de la demo
const AZULES = ["#0070f8", "#0058c4", "#4da3ff", "#003f8f", "#2f8bff", "#1a63c9"];
const azulDe = (nombre: string) => AZULES[[...nombre].reduce((s, c) => s + c.charCodeAt(0), 0) % AZULES.length];
const corto = (t: string, n = 46) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);
const COMENTARIOS_A_LA_VISTA = 3;

export function Avatar({ autor, chico }: { autor: Autor; chico?: boolean }) {
  return (
    <span className={`av${chico ? " chico" : ""}`} style={{ "--av": azulDe(autor.nombre) } as CSSProperties} title={autor.nombre}>
      {autor.iniciales}
      {!chico && autor.nivel > 0 && <i className="nv">{autor.nivel}</i>}
    </span>
  );
}

// Lo que comparten todas las acciones del muro: se espera a la base de datos, se refresca y, si falla, se dice por qué
function useAccion() {
  const router = useRouter();
  const [ocupado, empezar] = useTransition();
  const [aviso, setAviso] = useState("");
  const hacer = (accion: () => Promise<Resultado>, alAcabar?: () => void) => empezar(async () => {
    setAviso("");
    const r = await accion();
    if (!r.ok) return setAviso(r.error.mensaje);
    alAcabar?.();
    router.refresh();
  });
  return { ocupado, aviso, hacer };
}

function Comentarios({ p, comoEquipo }: { p: PublicacionVista; comoEquipo: boolean }) {
  const real = p.real!;
  const [todos, setTodos] = useState(false);
  const [texto, setTexto] = useState("");
  const { ocupado, aviso, hacer } = useAccion();
  const ocultos = Math.max(0, real.comentarios.length - COMENTARIOS_A_LA_VISTA);
  const vista = todos ? real.comentarios : real.comentarios.slice(-COMENTARIOS_A_LA_VISTA);
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (!texto.trim()) return;
    hacer(() => comentar({ publicacionId: p.id, texto, comoEquipo }), () => setTexto(""));
  };
  return (
    <div className="comentarios-c">
      {ocultos > 0 && !todos && <button type="button" className="ver-todos" onClick={() => setTodos(true)}>Ver los {real.comentarios.length} comentarios</button>}
      {vista.map((c) => (
        <div className="comentario-c" key={c.id}>
          <Avatar autor={c.autor} chico />
          <div>
            <strong>{c.autor.nombre} {c.autor.rol && <span className="rol">{c.autor.rol}</span>}<small>{c.hace}</small></strong>
            <p>{c.texto}</p>
            {c.puedoBorrar && <button type="button" className="enlace-c" disabled={ocupado} onClick={() => window.confirm("¿Borrar este comentario?") && hacer(() => borrarComentario(c.id))}>Borrar</button>}
          </div>
        </div>
      ))}
      <form className="comentar-c" onSubmit={enviar}>
        <textarea value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={2000} rows={1} placeholder={real.comentarios.length ? "Escribe un comentario…" : "Sé el primero en comentar…"} aria-label={`Comentar en «${p.titulo}»`} />
        <button type="submit" className="btn peque" disabled={ocupado || !texto.trim()}><Icon nombre="enviar" /> {ocupado ? "Enviando…" : "Comentar"}</button>
      </form>
      {aviso && <p className="aviso-c" role="alert">{aviso}</p>}
    </div>
  );
}

function Pie({ p, meGusta, onMeGusta }: { p: PublicacionVista; meGusta: boolean; onMeGusta: () => void }) {
  return (
    <div className="post-pie">
      <button type="button" className={`reaccion${meGusta ? " activa" : ""}`} onClick={onMeGusta} aria-pressed={meGusta}>
        <Icon nombre="corazon" /> {p.likes + (meGusta ? 1 : 0)}
      </button>
      <span className="reaccion"><Icon nombre="comunidad" /> {p.comentarios}</span>
      {p.quienesComentan.length > 0 && (
        <span className="apilados">
          <div>{p.quienesComentan.map((a) => <Avatar key={a.nombre} autor={a} chico />)}</div>
          {!p.real && `Último comentario ${p.hace}`}
        </span>
      )}
    </div>
  );
}

// Borrar (autor o equipo) y fijar (equipo), solo en las publicaciones de verdad
function Gestion({ p }: { p: PublicacionVista }) {
  const { ocupado, aviso, hacer } = useAccion();
  if (!p.real || (!p.real.puedoBorrar && !p.real.puedoFijar)) return null;
  return (
    <div className="gestion-c">
      {p.real.puedoFijar && <button type="button" className="enlace-c" disabled={ocupado} onClick={() => hacer(() => fijarPublicacion(p.id, !p.fijada))}>{p.fijada ? "Quitar de fijado" : "Fijar arriba"}</button>}
      {p.real.puedoBorrar && <button type="button" className="enlace-c rojo" disabled={ocupado} onClick={() => window.confirm("¿Borrar esta publicación y sus comentarios?") && hacer(() => borrarPublicacion(p.id))}>Borrar</button>}
      {aviso && <span className="aviso-c" role="alert">{aviso}</span>}
    </div>
  );
}

function Quien({ p }: { p: PublicacionVista }) {
  return (
    <div className="post-cab">
      <Avatar autor={p.autor} />
      <div>
        <strong>{p.autor.nombre} {p.autor.rol && <span className="rol">{p.autor.rol}</span>}</strong>
        <small>{p.hace} · {p.categoria}</small>
      </div>
      <Gestion p={p} />
    </div>
  );
}

function Post({ p, meGusta, onMeGusta, comoEquipo }: { p: PublicacionVista; meGusta: boolean; onMeGusta: () => void; comoEquipo: boolean }) {
  const clase = p.clase && <Link href={p.clase.href} className="post-clase"><Icon nombre="classroom" /> {p.clase.etiqueta}</Link>;
  const pie = <Pie p={p} meGusta={meGusta} onMeGusta={onMeGusta} />;
  const comentarios = p.real && <Comentarios p={p} comoEquipo={comoEquipo} />;
  // El anuncio fijado, como un cartel con su franja
  if (p.fijada) {
    return (
      <article className="post-c cartel pd-vidrio">
        <div className="franja"><span>{p.categoria} · fijado</span><span>{p.autor.nombre}</span></div>
        <div className="cuerpo"><Gestion p={p} /><h3>{p.titulo}</h3>{p.texto && <p>{p.texto}</p>}{clase}{pie}{comentarios}</div>
      </article>
    );
  }
  // La pregunta, como un bocadillo, con su pregunta lista para Maestro
  if (p.categoria === "Preguntas") {
    return (
      <article className="post-c bocadillo pd-vidrio">
        <Quien p={p} />
        <h3>{p.titulo}</h3>{p.texto && <p>{p.texto}</p>}{clase}
        <Link className="a-maestro" href={`/maestro?p=${encodeURIComponent(p.titulo)}`}><Icon nombre="maestro" /> Pregúntaselo también a Maestro →</Link>
        {pie}{comentarios}
      </article>
    );
  }
  return (
    <article className={`post-c pd-vidrio${p.categoria === "Victorias" ? " victoria" : ""}`}>
      <Quien p={p} />
      <h3>{p.titulo}</h3>{p.texto && <p>{p.texto}</p>}{clase}
      {pie}{comentarios}
    </article>
  );
}

type Props = { iniciales: PublicacionVista[]; yo: Autor; equipo: boolean; miembros: { total: number; enLinea: number }; caras: Autor[]; lateral: ReactNode };

export function Feed({ iniciales: posts, yo, equipo, miembros, caras, lateral }: Props) {
  const [filtro, setFiltro] = useState<Categoria | null>(null);
  const [meGusta, setMeGusta] = useState<Record<string, boolean>>({});
  const [abierto, setAbierto] = useState(false);
  const [tipo, setTipo] = useState<Categoria>("General");
  const [comoEquipo, setComoEquipo] = useState(equipo);
  const { ocupado, aviso, hacer } = useAccion();

  const visibles = posts.filter((p) => filtro === null || p.categoria === filtro);
  const cuantas = (c: Categoria) => posts.filter((p) => p.categoria === c).length;
  const marcado = (p: PublicacionVista) => meGusta[p.id] ?? p.real?.meGustaYo ?? false;
  const alternar = (p: PublicacionVista) => {
    const quiero = !marcado(p);
    setMeGusta((a) => ({ ...a, [p.id]: quiero }));
    if (p.real) hacer(() => alternarMeGusta(p.id, quiero));   // la demo solo cambia en pantalla
  };
  const nombre = yo.nombre.split(" ")[0];
  const frases = posts.slice(0, 8).map((p) => ({ id: p.id, quien: p.autor.nombre.split(" ")[0], que: `${VERBO[p.categoria]} ${corto(p.titulo)}` }));
  const tipos: Categoria[] = equipo ? ["Anuncios", ...CATEGORIAS_ALUMNO] : [...CATEGORIAS_ALUMNO];

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const datos = new FormData(form);
    const titulo = String(datos.get("titulo") ?? "").trim();
    if (!titulo) return;
    hacer(() => publicar({ categoria: tipo, titulo, texto: String(datos.get("texto") ?? ""), comoEquipo: equipo && comoEquipo }), () => {
      form.reset();
      setFiltro(null);
      setAbierto(false);
    });
  };

  return (
    <>
      <section className="pd-lienzo plaza-c pd-entra">
        <div className="pd-aurora" aria-hidden="true"><i /><i /><i /></div><div className="pd-rejilla" aria-hidden="true" />
        <div>
          <span className="pd-etiqueta">Comunidad Maestria</span>
          <h1 className="pd-titular">Aquí se celebran <em>los clientes cerrados</em></h1>
          <div className="gente">
            <span className="caras">{caras.map((a) => <Avatar key={a.nombre} autor={a} chico />)}</span>
            <span className="vivo" aria-hidden="true" /><span><b>{miembros.enLinea} en línea</b> · {miembros.total} miembros</span>
          </div>
        </div>
        <div className="historias" role="group" aria-label="Ver por tipo">
          {CATEGORIAS.filter((c) => c !== "General").map((c) => (
            <button key={c} type="button" className={`historia${filtro === c ? " si" : ""}`} onClick={() => setFiltro(filtro === c ? null : c)} aria-pressed={filtro === c}>
              <span className="aro"><span><Icon nombre={ICONO[c]} /></span><em>{cuantas(c)}</em></span>{c}
            </button>
          ))}
        </div>
        {frases.length > 0 && (
          <div className="cinta" aria-hidden="true">
            <div>{[...frases, ...frases].map((f, i) => <span key={`${f.id}-${i}`}><b>{f.quien}</b> {f.que}</span>)}</div>
          </div>
        )}
      </section>

      <div className="tres-c">
        <nav className="canales pd-vidrio" aria-label="Canales">
          <span className="pd-etiqueta">Canales</span>
          <button type="button" className={filtro === null ? "si" : undefined} onClick={() => setFiltro(null)} aria-pressed={filtro === null}><Icon nombre="capas" />Todo<span>{posts.length}</span></button>
          {CATEGORIAS.map((c) => (
            <button type="button" key={c} className={filtro === c ? "si" : undefined} onClick={() => setFiltro(c)} aria-pressed={filtro === c}><Icon nombre={ICONO[c]} />{c}<span>{cuantas(c)}</span></button>
          ))}
        </nav>

        <div className="muro">
          <form className="composer-c pd-vidrio" onSubmit={enviar}>
            <div className="fila">
              <Avatar autor={equipo && comoEquipo ? { nombre: "Equipo Maestria", iniciales: "CM", nivel: 0, color: "" } : yo} />
              <input name="titulo" maxLength={200} placeholder={`Comparte algo con la comunidad, ${nombre}…`} onFocus={() => setAbierto(true)} autoComplete="off" aria-label="Título de tu publicación" />
            </div>
            {abierto && <textarea name="texto" maxLength={5000} placeholder="Cuenta tu avance, tu duda o tu victoria" aria-label="Texto de tu publicación" />}
            {abierto && equipo && (
              <label className="como-equipo"><input type="checkbox" checked={comoEquipo} onChange={(e) => setComoEquipo(e.target.checked)} /> Publicar y comentar como «Equipo Maestria»</label>
            )}
            <div className="tipos">
              {tipos.map((c) => (
                <button key={c} type="button" className={tipo === c ? "si" : undefined} aria-pressed={tipo === c} onClick={() => { setTipo(c); setAbierto(true); }}>{EN_SINGULAR[c]}</button>
              ))}
              {abierto && <button type="button" className="btn-sec" onClick={() => setAbierto(false)}>Cancelar</button>}
              <button type="submit" className="btn" disabled={ocupado}><Icon nombre="enviar" /> {ocupado ? "Publicando…" : "Publicar"}</button>
            </div>
            {aviso && <p className="aviso-c" role="alert">{aviso}</p>}
          </form>
          {visibles.map((p) => <Post key={p.id} p={p} meGusta={marcado(p)} onMeGusta={() => alternar(p)} comoEquipo={equipo && comoEquipo} />)}
          {!visibles.length && <p className="vacio-c">Todavía no hay publicaciones en este canal.</p>}
        </div>

        <aside className="lateral-c">{lateral}</aside>
      </div>
    </>
  );
}
