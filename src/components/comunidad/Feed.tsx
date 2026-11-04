"use client";
// Comunidad «premium» (maqueta comunidad-d.html, elegida por Cristian el 2 nov): portada azul noche fina con historias y la
// cinta de actividad, canales a la izquierda, el muro en el centro (el anuncio como cartel, la pregunta como bocadillo con
// enlace a Maestro) y el lateral a la derecha. Comunidad real (Jose, 3 nov): publicar, comentar, «me gusta», borrar y fijar
// se guardan en la base de datos, con el mismo formato que tenía la demo (lib/demo, ya no se enseña).
// El acceso a «Directos» y el enlace a Maestro, solo si el alumno ve esas secciones (engranaje; Cristian, 3 nov).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { alternarMeGusta, borrarComentario, borrarPublicacion, comentar, fijarPublicacion, publicar } from "@/lib/acciones/comunidad";
import { CATEGORIAS_ALUMNO, FOTO_EQUIPO, type PublicacionVista } from "@/lib/comunidad/comunidad";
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
const IDEAS: { c: Categoria; texto: string }[] = [
  { c: "General", texto: "Me presento: quién soy y qué voy a construir con IA" },
  { c: "Victorias", texto: "Mi primera victoria con el programa" },
  { c: "Preguntas", texto: "Me he quedado atascado en…" },
];

// Con foto (la actual del autor, firmada; el equipo, el logo), la foto; sin foto, las iniciales (Cristian, 4 nov)
export function Avatar({ autor, chico }: { autor: Autor; chico?: boolean }) {
  const equipo = autor.foto === FOTO_EQUIPO;
  return (
    <span className={`av${chico ? " chico" : ""}${autor.foto ? " con-foto" : ""}${equipo ? " equipo" : ""}`} style={{ "--av": azulDe(autor.nombre) } as CSSProperties} title={autor.nombre}>
      {/* URL firmada de 1 hora del bucket privado: next/image la cachearía más que la firma (como el Ranking) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {autor.foto ? <img src={autor.foto} alt="" loading="lazy" /> : autor.iniciales}
      {!chico && autor.nivel > 0 && <i className="nv">{autor.nivel}</i>}
    </span>
  );
}

// Lo que comparten todas las acciones del muro: se espera a la base de datos, se refresca y, si falla, se dice por qué
// (y alFallar deshace lo que se cambió en pantalla)
function useAccion() {
  const router = useRouter();
  const [ocupado, empezar] = useTransition();
  const [aviso, setAviso] = useState("");
  const hacer = (accion: () => Promise<Resultado>, alAcabar?: () => void, alFallar?: () => void) => empezar(async () => {
    setAviso("");
    // Sin red o con el servidor caído la acción lanza en vez de devolver un fallo: se trata igual
    const r = await accion().catch((): Resultado => ({ ok: false, error: { codigo: "red", mensaje: "No se pudo guardar. Revisa tu conexión e inténtalo de nuevo." } }));
    if (!r.ok) {
      alFallar?.();
      return setAviso(r.error.mensaje);
    }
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

function Pie({ p, meGusta, onMeGusta, abierto, onComentarios }: { p: PublicacionVista; meGusta: boolean; onMeGusta: () => void; abierto: boolean; onComentarios: () => void }) {
  const ultimo = p.real ? p.real.ultimoComentario : p.hace;
  return (
    <div className="post-pie">
      <button type="button" className={`reaccion${meGusta ? " activa" : ""}`} onClick={onMeGusta} aria-pressed={meGusta} aria-label="Me gusta">
        <Icon nombre="corazon" /> {p.likes + (meGusta ? 1 : 0)}
      </button>
      <button type="button" className={`reaccion${abierto ? " abierta" : ""}`} onClick={onComentarios} aria-expanded={abierto} aria-label={`Comentarios (${p.comentarios})`}>
        <Icon nombre="comunidad" /> {p.comentarios || "Comentar"}
      </button>
      {p.quienesComentan.length > 0 && (
        <span className="apilados">
          <div>{p.quienesComentan.map((a) => <Avatar key={a.nombre} autor={a} chico />)}</div>
          {ultimo && `Último comentario ${ultimo}`}
        </span>
      )}
    </div>
  );
}

// «⋯» con fijar (equipo) y borrar (autor o equipo), solo en las publicaciones de verdad
function Gestion({ p }: { p: PublicacionVista }) {
  const [menu, setMenu] = useState(false);
  const { ocupado, aviso, hacer } = useAccion();
  if (!p.real || (!p.real.puedoBorrar && !p.real.puedoFijar)) return null;
  return (
    <div className="gestion-c">
      <button type="button" className="mas-c" aria-expanded={menu} aria-label="Opciones de la publicación" onClick={() => setMenu((m) => !m)}>⋯</button>
      {menu && (
        <div className="menu-c pd-vidrio" role="menu">
          {p.real.puedoFijar && <button type="button" role="menuitem" disabled={ocupado} onClick={() => hacer(() => fijarPublicacion(p.id, !p.fijada), () => setMenu(false))}>{p.fijada ? "Quitar de fijado" : "Fijar arriba"}</button>}
          {p.real.puedoBorrar && <button type="button" role="menuitem" className="rojo" disabled={ocupado} onClick={() => window.confirm("¿Borrar esta publicación y sus comentarios?") && hacer(() => borrarPublicacion(p.id))}>Borrar</button>}
        </div>
      )}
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
      {p.fijada && <span className="pin">📌 Fijado</span>}
      <Gestion p={p} />
    </div>
  );
}

// Todas con el mismo formato (Jose, 3 nov): la fijada lleva su marca, la pregunta su bocadillo y su enlace a Maestro, y la
// victoria su filo verde. Los comentarios se abren al pulsar su botón.
function Post({ p, comoEquipo, maestro }: { p: PublicacionVista; comoEquipo: boolean; maestro: boolean }) {
  const [abierto, setAbierto] = useState(false);
  // «Me gusta» al momento; si la base de datos falla, el corazón vuelve a como estaba y el aviso sale aquí (Cristian, 3 nov)
  const [mio, setMio] = useState<boolean | null>(null);
  const meGusta = mio ?? p.real?.meGustaYo ?? false;
  const { aviso, hacer } = useAccion();
  const alternar = () => {
    const quiero = !meGusta;
    setMio(quiero);
    if (p.real) hacer(() => alternarMeGusta(p.id, quiero), undefined, () => setMio(null));   // la demo solo cambia en pantalla
  };
  const clases = ["post-c", "pd-vidrio", p.fijada && "fijada-c", p.categoria === "Preguntas" && "bocadillo", p.categoria === "Victorias" && "victoria"].filter(Boolean).join(" ");
  return (
    <article className={clases}>
      <Quien p={p} />
      <h3>{p.titulo}</h3>{p.texto && <p>{p.texto}</p>}
      {p.clase && <Link href={p.clase.href} className="post-clase"><Icon nombre="classroom" /> {p.clase.etiqueta}</Link>}
      {p.categoria === "Preguntas" && maestro && <Link className="a-maestro" href={`/maestro?p=${encodeURIComponent(p.titulo)}`}><Icon nombre="maestro" /> Pregúntaselo también a Maestro →</Link>}
      <Pie p={p} meGusta={meGusta} onMeGusta={alternar} abierto={abierto} onComentarios={() => setAbierto((a) => !a)} />
      {aviso && <p className="aviso-c" role="alert">{aviso}</p>}
      {abierto && p.real && <Comentarios p={p} comoEquipo={comoEquipo} />}
    </article>
  );
}

// fallo: no se pudieron leer las publicaciones (se avisa en vez de decir que no hay). directos / maestro: si las ve.
type Props = {
  iniciales: PublicacionVista[]; fallo: boolean; directos: boolean; maestro: boolean; yo: Autor; equipo: boolean;
  miembros: { total: number; activosHoy: number }; caras: Autor[]; lateral: ReactNode;
};

export function Feed({ iniciales: posts, fallo, directos, maestro, yo, equipo, miembros, caras, lateral }: Props) {
  const [filtro, setFiltro] = useState<Categoria | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [tipo, setTipo] = useState<Categoria>("General");
  const [comoEquipo, setComoEquipo] = useState(equipo);
  const { ocupado, aviso, hacer } = useAccion();
  const tituloRef = useRef<HTMLInputElement>(null);
  // Ideas para estrenar el muro vacío: rellenan la caja de publicar con su tipo (Cristian, 3 nov)
  const empezarCon = (c: Categoria, texto: string) => {
    setTipo(c); setFiltro(null); setAbierto(true);
    if (tituloRef.current) { tituloRef.current.value = texto; tituloRef.current.focus(); }
  };

  const visibles = posts.filter((p) => filtro === null || p.categoria === filtro);
  const cuantas = (c: Categoria) => posts.filter((p) => p.categoria === c).length;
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
            {caras.length > 0 && <span className="caras">{caras.map((a) => <Avatar key={a.nombre} autor={a} chico />)}</span>}
            {miembros.total > 0
              ? <><span className="vivo" aria-hidden="true" /><span><b>{miembros.activosHoy} {miembros.activosHoy === 1 ? "activo" : "activos"} hoy</b> · {miembros.total} {miembros.total === 1 ? "miembro" : "miembros"}</span></>
              : <span><b>Recién abierta</b> · sé de los primeros en publicar</span>}
          </div>
        </div>
        <div className="historias" role="group" aria-label="Ver por tipo">
          {CATEGORIAS.filter((c) => c !== "General").map((c) => (
            <button key={c} type="button" className={`historia${filtro === c ? " si" : ""}`} onClick={() => setFiltro(filtro === c ? null : c)} aria-pressed={filtro === c}>
              <span className="aro"><span><Icon nombre={ICONO[c]} /></span><em>{cuantas(c)}</em></span>{c}
            </button>
          ))}
          {directos && <Link className="historia" href="/calendario"><span className="aro"><span><Icon nombre="video" /></span></span>Directos</Link>}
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
              <Avatar autor={equipo && comoEquipo ? { nombre: "Equipo Maestria", iniciales: "CM", nivel: 0, color: "", foto: FOTO_EQUIPO } : yo} />
              <input ref={tituloRef} name="titulo" maxLength={200} placeholder={`Comparte algo con la comunidad, ${nombre}…`} onFocus={() => setAbierto(true)} autoComplete="off" aria-label="Título de tu publicación" />
            </div>
            {abierto && <textarea name="texto" maxLength={5000} placeholder="Cuenta tu avance, tu duda o tu victoria" aria-label="Texto de tu publicación" />}
            {abierto && equipo && (
              <label className="como-equipo"><input type="checkbox" checked={comoEquipo} onChange={(e) => setComoEquipo(e.target.checked)} /><span>Publicar y comentar como <b>Equipo Maestria</b></span></label>
            )}
            <div className="tipos">
              <div className="chips" role="group" aria-label="Tipo de publicación">
                {tipos.map((c) => (
                  <button key={c} type="button" className={tipo === c ? "si" : undefined} aria-pressed={tipo === c} onClick={() => { setTipo(c); setAbierto(true); }}>{EN_SINGULAR[c]}</button>
                ))}
              </div>
              <div className="acciones">
                {abierto && <button type="button" className="btn-sec" onClick={() => setAbierto(false)}>Cancelar</button>}
                <button type="submit" className="btn" disabled={ocupado}><Icon nombre="enviar" /> {ocupado ? "Publicando…" : "Publicar"}</button>
              </div>
            </div>
            {aviso && <p className="aviso-c" role="alert">{aviso}</p>}
          </form>
          {visibles.map((p) => <Post key={p.id} p={p} comoEquipo={equipo && comoEquipo} maestro={maestro} />)}
          {fallo
            ? <p className="aviso-c" role="alert">No se pudieron cargar las publicaciones. Recarga la página en un momento.</p>
            : !visibles.length && (posts.length ? <p className="vacio-c">Todavía no hay publicaciones en este canal.</p> : (
              <section className="pd-vidrio estrena-c">
                <span className="pd-etiqueta">Comunidad recién abierta</span>
                <h3>Estrena la comunidad</h3>
                <p>Todavía no ha publicado nadie. Lo primero que se lee aquí marca el tono: elige una idea y escríbela a tu manera.</p>
                <div className="ideas-c">
                  {IDEAS.filter((i) => tipos.includes(i.c)).map((i) => (
                    <button key={i.texto} type="button" onClick={() => empezarCon(i.c, i.texto)}><Icon nombre={ICONO[i.c]} />{i.texto}</button>
                  ))}
                </div>
              </section>
            ))}
        </div>

        <aside className="lateral-c">{lateral}</aside>
      </div>
    </>
  );
}
