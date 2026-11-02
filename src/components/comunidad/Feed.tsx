"use client";
// Comunidad «premium» (maqueta comunidad-d.html, elegida por Cristian el 2 nov): portada azul noche fina con historias y la
// cinta de actividad, canales a la izquierda, el muro en el centro (el anuncio como cartel, la pregunta como bocadillo con
// enlace a Maestro) y el lateral a la derecha. Sigue con las publicaciones de demo y el estado local («me gusta», publicar).
import Link from "next/link";
import { useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { CATEGORIAS, type Autor, type Categoria, type Publicacion } from "@/lib/demo";

type NombreIcono = Parameters<typeof Icon>[0]["nombre"];
const ICONO: Record<Categoria, NombreIcono> = { Anuncios: "megafono", Entregables: "check", Preguntas: "pregunta", Victorias: "trofeo", General: "comunidad" };
// Lo que dice la cinta de actividad de cada tipo de publicación
const VERBO: Record<Categoria, string> = { Anuncios: "anunció", Entregables: "subió su entregable:", Preguntas: "preguntó", Victorias: "compartió una victoria:", General: "publicó" };
// Solo azules de la marca (Cristian, 2 nov): el color del avatar sale del nombre, no del de la demo
const AZULES = ["#0070f8", "#0058c4", "#4da3ff", "#003f8f", "#2f8bff", "#1a63c9"];
const azulDe = (nombre: string) => AZULES[[...nombre].reduce((s, c) => s + c.charCodeAt(0), 0) % AZULES.length];
const corto = (t: string, n = 46) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);

export function Avatar({ autor, chico }: { autor: Autor; chico?: boolean }) {
  return (
    <span className={`av${chico ? " chico" : ""}`} style={{ "--av": azulDe(autor.nombre) } as CSSProperties} title={autor.nombre}>
      {autor.iniciales}
      {!chico && autor.nivel > 0 && <i className="nv">{autor.nivel}</i>}
    </span>
  );
}

function Pie({ p, meGusta, onMeGusta }: { p: Publicacion; meGusta: boolean; onMeGusta: () => void }) {
  return (
    <div className="post-pie">
      <button type="button" className={`reaccion${meGusta ? " activa" : ""}`} onClick={onMeGusta} aria-pressed={meGusta}>
        <Icon nombre="corazon" /> {p.likes + (meGusta ? 1 : 0)}
      </button>
      <span className="reaccion"><Icon nombre="comunidad" /> {p.comentarios}</span>
      {p.quienesComentan.length > 0 && (
        <span className="apilados">
          <div>{p.quienesComentan.map((a) => <Avatar key={a.nombre} autor={a} chico />)}</div>
          Último comentario {p.hace}
        </span>
      )}
    </div>
  );
}

function Quien({ p }: { p: Publicacion }) {
  return (
    <div className="post-cab">
      <Avatar autor={p.autor} />
      <div>
        <strong>{p.autor.nombre} {p.autor.rol && <span className="rol">{p.autor.rol}</span>}</strong>
        <small>{p.hace} · {p.categoria}</small>
      </div>
    </div>
  );
}

function Post({ p, meGusta, onMeGusta }: { p: Publicacion; meGusta: boolean; onMeGusta: () => void }) {
  const clase = p.clase && <Link href={p.clase.href} className="post-clase"><Icon nombre="classroom" /> {p.clase.etiqueta}</Link>;
  // El anuncio fijado, como un cartel con su franja
  if (p.fijada) {
    return (
      <article className="post-c cartel pd-vidrio">
        <div className="franja"><span>{p.categoria} · fijado</span><span>{p.autor.nombre}</span></div>
        <div className="cuerpo"><h3>{p.titulo}</h3><p>{p.texto}</p>{clase}<Pie p={p} meGusta={meGusta} onMeGusta={onMeGusta} /></div>
      </article>
    );
  }
  // La pregunta, como un bocadillo, con su pregunta lista para Maestro
  if (p.categoria === "Preguntas") {
    return (
      <article className="post-c bocadillo pd-vidrio">
        <Quien p={p} />
        <h3>{p.titulo}</h3><p>{p.texto}</p>{clase}
        <Link className="a-maestro" href={`/maestro?p=${encodeURIComponent(p.titulo)}`}><Icon nombre="maestro" /> Pregúntaselo también a Maestro →</Link>
        <Pie p={p} meGusta={meGusta} onMeGusta={onMeGusta} />
      </article>
    );
  }
  return (
    <article className={`post-c pd-vidrio${p.categoria === "Victorias" ? " victoria" : ""}`}>
      <Quien p={p} />
      <h3>{p.titulo}</h3><p>{p.texto}</p>{clase}
      <Pie p={p} meGusta={meGusta} onMeGusta={onMeGusta} />
    </article>
  );
}

type Props = { iniciales: Publicacion[]; yo: Autor; miembros: { total: number; enLinea: number }; caras: Autor[]; lateral: ReactNode };

export function Feed({ iniciales, yo, miembros, caras, lateral }: Props) {
  const [posts, setPosts] = useState(iniciales);
  const [filtro, setFiltro] = useState<Categoria | null>(null);
  const [meGusta, setMeGusta] = useState<string[]>([]);
  const [abierto, setAbierto] = useState(false);
  const [tipo, setTipo] = useState<Categoria>("General");

  const visibles = posts.filter((p) => filtro === null || p.categoria === filtro);
  const cuantas = (c: Categoria) => posts.filter((p) => p.categoria === c).length;
  const alternarMeGusta = (id: string) => setMeGusta((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));
  const nombre = yo.nombre.split(" ")[0];
  const frases = posts.slice(0, 8).map((p) => ({ id: p.id, quien: p.autor.nombre.split(" ")[0], que: `${VERBO[p.categoria]} ${corto(p.titulo)}` }));

  const publicar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const titulo = String(datos.get("titulo") ?? "").trim();
    if (!titulo) return;
    const nueva: Publicacion = { id: `nueva-${posts.length}`, autor: yo, hace: "ahora", categoria: tipo, titulo, texto: String(datos.get("texto") ?? "").trim(), likes: 0, comentarios: 0, quienesComentan: [] };
    setPosts([...posts.filter((p) => p.fijada), nueva, ...posts.filter((p) => !p.fijada)]);
    setFiltro(null);
    setAbierto(false);
    e.currentTarget.reset();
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
          <Link className="historia" href="/calendario"><span className="aro"><span><Icon nombre="video" /></span></span>Directos</Link>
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
          <form className="composer-c pd-vidrio" onSubmit={publicar}>
            <div className="fila">
              <Avatar autor={yo} />
              <input name="titulo" placeholder={`Comparte algo con la comunidad, ${nombre}…`} onFocus={() => setAbierto(true)} autoComplete="off" aria-label="Título de tu publicación" />
            </div>
            {abierto && <textarea name="texto" placeholder="Cuenta tu avance, tu duda o tu victoria" aria-label="Texto de tu publicación" />}
            <div className="tipos">
              {(["Victorias", "Preguntas", "Entregables", "General"] as Categoria[]).map((c) => (
                <button key={c} type="button" className={tipo === c ? "si" : undefined} aria-pressed={tipo === c} onClick={() => { setTipo(c); setAbierto(true); }}>{c === "Victorias" ? "Victoria" : c === "Preguntas" ? "Pregunta" : c === "Entregables" ? "Entregable" : "General"}</button>
              ))}
              {abierto && <button type="button" className="btn-sec" onClick={() => setAbierto(false)}>Cancelar</button>}
              <button type="submit" className="btn"><Icon nombre="enviar" /> Publicar</button>
            </div>
          </form>
          {visibles.map((p) => <Post key={p.id} p={p} meGusta={meGusta.includes(p.id)} onMeGusta={() => alternarMeGusta(p.id)} />)}
          {!visibles.length && <p className="vacio-c">Todavía no hay publicaciones en este canal.</p>}
        </div>

        <aside className="lateral-c">{lateral}</aside>
      </div>
    </>
  );
}
