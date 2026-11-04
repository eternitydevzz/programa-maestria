"use client";
// Comunidad «premium» (maqueta comunidad-d.html, elegida por Cristian el 2 nov): portada azul noche fina con historias y la
// cinta de actividad, canales a la izquierda, el muro en el centro y el lateral a la derecha. Caja de publicar, muro y
// Líderes rediseñados el 4 nov (boceto comunidad-composer.html, Cristian: Propuesta A y color por tipo). Comunidad real (Jose, 3 nov): publicar, comentar, «me gusta», borrar y fijar
// se guardan en la base de datos, con el mismo formato que tenía la demo (lib/demo, ya no se enseña).
// El acceso a «Directos» y el enlace a Maestro, solo si el alumno ve esas secciones (engranaje; Cristian, 3 nov).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { alternarMeGusta, borrarComentario, borrarPublicacion, comentar, fijarPublicacion, publicar } from "@/lib/acciones/comunidad";
import { BotonesAdjuntar, Borrador, useAdjuntos, VerAdjuntos } from "@/components/comunidad/Adjuntos";
import { CATEGORIAS_ALUMNO, FOTO_EQUIPO, type ClaseElegible, type PublicacionVista } from "@/lib/comunidad/comunidad";
import { CATEGORIAS, type Autor, type Categoria } from "@/lib/demo";
import type { Resultado } from "@/lib/validacion";

type NombreIcono = Parameters<typeof Icon>[0]["nombre"];
const ICONO: Record<Categoria, NombreIcono> = { Anuncios: "megafono", Entregables: "check", Preguntas: "pregunta", Victorias: "trofeo", General: "comunidad" };
// Lo que dice la cinta de actividad de cada tipo de publicación
const VERBO: Record<Categoria, string> = { Anuncios: "anunció", Entregables: "subió su entregable:", Preguntas: "preguntó", Victorias: "compartió una victoria:", General: "publicó" };
const EN_SINGULAR: Record<Categoria, string> = { Anuncios: "Anuncio", Entregables: "Entregable", Preguntas: "Pregunta", Victorias: "Victoria", General: "General" };
// El color de cada tipo (boceto aprobado por Cristian el 4 nov: «color por tipo»), en comunidad.css como .tipo-*
const TIPO_CSS: Record<Categoria, string> = { Anuncios: "anuncio", Entregables: "entregable", Preguntas: "pregunta", Victorias: "victoria", General: "general" };
// Lo que se pide al escribir cada tipo
const AYUDA: Record<Categoria, { titulo: string; texto: string }> = {
  General: { titulo: "¿De qué quieres hablar?", texto: "Cuenta tu avance, tu duda o tu victoria…" },
  Victorias: { titulo: "¿Qué has conseguido?", texto: "Qué lograste, cómo y con qué clase…" },
  Preguntas: { titulo: "¿En qué te has atascado?", texto: "Qué intentaste, qué pasó y dónde te atascaste…" },
  Entregables: { titulo: "¿Qué entregable compartes?", texto: "El enlace a tu entregable y qué quieres que te revisemos…" },
  Anuncios: { titulo: "Título del anuncio", texto: "La novedad para todos los alumnos…" },
};
const ATAJOS: Categoria[] = ["Victorias", "Preguntas", "Entregables"];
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
export function Avatar({ autor, chico, grande }: { autor: Autor; chico?: boolean; grande?: boolean }) {
  const equipo = autor.foto === FOTO_EQUIPO;
  return (
    <span className={`av${chico ? " chico" : ""}${grande ? " grande" : ""}${autor.foto ? " con-foto" : ""}${equipo ? " equipo" : ""}`} style={{ "--av": azulDe(autor.nombre) } as CSSProperties} title={autor.nombre}>
      {/* URL firmada de 1 hora del bucket privado: next/image la cachearía más que la firma (como el Ranking) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {autor.foto ? <img src={autor.foto} alt="" loading="lazy" /> : autor.iniciales}
      {!chico && !grande && autor.nivel > 0 && <i className="nv">{autor.nivel}</i>}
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

// Quien escribe: yo o, si el equipo marca «Equipo», el Equipo Maestria con su logo
const EQUIPO: Autor = { nombre: "Equipo Maestria", iniciales: "CM", nivel: 0, color: "", foto: FOTO_EQUIPO };

function Comentarios({ p, comoEquipo, yo, clases }: { p: PublicacionVista; comoEquipo: boolean; yo: Autor; clases: ClaseElegible[] }) {
  const real = p.real!;
  const [todos, setTodos] = useState(false);
  const [texto, setTexto] = useState("");
  const adj = useAdjuntos();
  const { ocupado, aviso, hacer } = useAccion();
  const ocultos = Math.max(0, real.comentarios.length - COMENTARIOS_A_LA_VISTA);
  const vista = todos ? real.comentarios : real.comentarios.slice(-COMENTARIOS_A_LA_VISTA);
  const puedeEnviar = (texto.trim().length > 0 || adj.hay) && !adj.preparando;
  const [avisoEnvio, setAvisoEnvio] = useState("");
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (!puedeEnviar) return;
    const envio = adj.paraEnviar();
    if ("error" in envio) return setAvisoEnvio(envio.error ?? "");
    setAvisoEnvio("");
    hacer(() => comentar({ publicacionId: p.id, texto, comoEquipo, ...envio.datos }, envio.archivos), () => { setTexto(""); adj.vaciar(); });
  };
  return (
    <div className="comentarios-c">
      {ocultos > 0 && !todos && <button type="button" className="ver-todos" onClick={() => setTodos(true)}>Ver los {real.comentarios.length} comentarios</button>}
      {vista.map((c) => (
        <div className="comentario-c" key={c.id}>
          <Avatar autor={c.autor} chico />
          <div>
            <strong>{c.autor.nombre} {c.autor.rol && <span className="rol">{c.autor.rol}</span>}<small>{c.hace}</small></strong>
            {c.texto && <p>{c.texto}</p>}
            <VerAdjuntos adjuntos={c.adjuntos} />
            {c.puedoBorrar && <button type="button" className="enlace-c" disabled={ocupado} onClick={() => window.confirm("¿Borrar este comentario?") && hacer(() => borrarComentario(c.id))}>Borrar</button>}
          </div>
        </div>
      ))}
      <form className="comentar-c" onSubmit={enviar}>
        <Avatar autor={comoEquipo ? EQUIPO : yo} chico />
        <div className="campo-comentar-c">
          <textarea value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={2000} rows={1} placeholder={real.comentarios.length ? "Escribe un comentario…" : "Sé el primero en comentar…"} aria-label={`Comentar en «${p.titulo}»`} />
          <BotonesAdjuntar a={adj} clases={clases} chico />
        </div>
        <button type="submit" className="enviar-c" disabled={ocupado || !puedeEnviar} aria-label={ocupado ? "Enviando…" : "Comentar"} title="Comentar"><Icon nombre="enviar" /></button>
      </form>
      <Borrador a={adj} />
      {(aviso || avisoEnvio) && <p className="aviso-c" role="alert">{avisoEnvio || aviso}</p>}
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

// Cabecera (boceto aprobado el 4 nov): foto, nombre y hace cuánto; el tipo, con su icono y su color, a la derecha
function Quien({ p }: { p: PublicacionVista }) {
  return (
    <div className="post-cab">
      <Avatar autor={p.autor} />
      <div>
        <strong>{p.autor.nombre} {p.autor.rol && <span className="rol">{p.autor.rol}</span>}</strong>
        <small>{p.hace}</small>
      </div>
      <span className="marca-tipo"><Icon nombre={ICONO[p.categoria]} />{EN_SINGULAR[p.categoria]}</span>
      <Gestion p={p} />
    </div>
  );
}

// Todas con el mismo formato (boceto del 4 nov): una línea fina del color de su tipo a la izquierda; la fijada, una franja
// arriba; la pregunta, su enlace a Maestro. Los comentarios se abren al pulsar su botón.
function Post({ p, comoEquipo, maestro, yo, clases }: { p: PublicacionVista; comoEquipo: boolean; maestro: boolean; yo: Autor; clases: ClaseElegible[] }) {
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
  const css = ["post-c", "pd-vidrio", `tipo-${TIPO_CSS[p.categoria]}`, p.fijada && "fijada-c"].filter(Boolean).join(" ");
  return (
    <article className={css}>
      {p.fijada && <div className="franja-fijado"><Icon nombre="pin" />Fijado por el equipo</div>}
      <Quien p={p} />
      <h3>{p.titulo}</h3>{p.texto && <p>{p.texto}</p>}
      <VerAdjuntos adjuntos={p.adjuntos} />
      {p.categoria === "Preguntas" && maestro && <Link className="a-maestro" href={`/maestro?p=${encodeURIComponent(p.titulo)}`}><Icon nombre="maestro" /> Pregúntaselo también a Maestro →</Link>}
      <Pie p={p} meGusta={meGusta} onMeGusta={alternar} abierto={abierto} onComentarios={() => setAbierto((a) => !a)} />
      {aviso && <p className="aviso-c" role="alert">{aviso}</p>}
      {abierto && p.real && <Comentarios p={p} comoEquipo={comoEquipo} yo={yo} clases={clases} />}
    </article>
  );
}

// fallo: no se pudieron leer las publicaciones (se avisa en vez de decir que no hay). directos / maestro: si las ve.
type Props = {
  iniciales: PublicacionVista[]; fallo: boolean; directos: boolean; maestro: boolean; yo: Autor; equipo: boolean;
  miembros: { total: number; activosHoy: number }; caras: Autor[]; lateral: ReactNode;
  clases: ClaseElegible[];   // las que se pueden adjuntar (las que ya puede abrir)
};

export function Feed({ iniciales: posts, fallo, directos, maestro, yo, equipo, miembros, caras, lateral, clases }: Props) {
  const adj = useAdjuntos();
  const [avisoEnvio, setAvisoEnvio] = useState("");
  const [filtro, setFiltro] = useState<Categoria | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [tipo, setTipo] = useState<Categoria>("General");
  const [comoEquipo, setComoEquipo] = useState(equipo);
  const [titulo, setTitulo] = useState("");
  const [texto, setTexto] = useState("");
  const [menuTipo, setMenuTipo] = useState(false);
  const { ocupado, aviso, hacer } = useAccion();
  const cajaRef = useRef<HTMLFormElement>(null);
  // Abrir la caja (con un tipo, si viene de un atajo o de una idea) y poner el cursor en el título
  const abrir = (c?: Categoria, conTitulo?: string) => {
    if (c) setTipo(c);
    if (conTitulo !== undefined) setTitulo(conTitulo);
    setAbierto(true);
    requestAnimationFrame(() => cajaRef.current?.querySelector<HTMLInputElement>("input[name=titulo]")?.focus());
  };
  // Ideas para estrenar el muro vacío: rellenan la caja de publicar con su tipo (Cristian, 3 nov)
  const empezarCon = (c: Categoria, t: string) => { setFiltro(null); abrir(c, t); };
  const cerrar = () => { setAbierto(false); setMenuTipo(false); };
  // El menú de tipos se cierra al tocar fuera o con Esc
  useEffect(() => {
    if (!menuTipo) return;
    const fuera = (e: MouseEvent) => { if (!(e.target as Element).closest(".selector-tipo")) setMenuTipo(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuTipo(false); };
    document.addEventListener("mousedown", fuera); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", fuera); document.removeEventListener("keydown", esc); };
  }, [menuTipo]);

  const visibles = posts.filter((p) => filtro === null || p.categoria === filtro);
  const cuantas = (c: Categoria) => posts.filter((p) => p.categoria === c).length;
  const nombre = yo.nombre.split(" ")[0];
  const frases = posts.slice(0, 8).map((p) => ({ id: p.id, quien: p.autor.nombre.split(" ")[0], que: `${VERBO[p.categoria]} ${corto(p.titulo)}` }));
  const tipos: Categoria[] = equipo ? ["Anuncios", ...CATEGORIAS_ALUMNO] : [...CATEGORIAS_ALUMNO];

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!titulo.trim() || adj.preparando) return;
    const envio = adj.paraEnviar();
    if ("error" in envio) return setAvisoEnvio(envio.error ?? "");
    setAvisoEnvio("");
    hacer(() => publicar({ categoria: tipo, titulo, texto, comoEquipo: equipo && comoEquipo, ...envio.datos }, envio.archivos), () => {
      setTitulo(""); setTexto(""); adj.vaciar();
      setFiltro(null);
      cerrar();
    });
  };
  const autorCaja = equipo && comoEquipo ? EQUIPO : yo;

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
          {/* Caja de publicar, Propuesta A (Cristian, 4 nov): cerrada, una línea con tu foto y 3 atajos; abierta, tu foto y
              tu nombre con el tipo debajo («General ▾»), el título grande y el texto. El equipo elige «Tú / Equipo». */}
          {!abierto ? (
            <div className="caja-cerrada pd-vidrio">
              <Avatar autor={autorCaja} />
              <button type="button" className="falso-c" onClick={() => abrir()}>¿Qué quieres compartir, {nombre}?</button>
              <div className="atajos-c">
                {ATAJOS.map((c) => (
                  <button key={c} type="button" className={`tipo-${TIPO_CSS[c]}`} onClick={() => abrir(c)} title={EN_SINGULAR[c]} aria-label={`Publicar una ${EN_SINGULAR[c].toLowerCase()}`}><Icon nombre={ICONO[c]} /></button>
                ))}
              </div>
            </div>
          ) : (
            <form ref={cajaRef} className="composer-c pd-vidrio" onSubmit={enviar}>
              <div className="cab-c">
                <Avatar autor={autorCaja} />
                <div className="quien-c">
                  <b>{autorCaja.nombre}</b>
                  <div className="selector-tipo">
                    <button type="button" className={`selector-c tipo-${TIPO_CSS[tipo]}`} aria-haspopup="menu" aria-expanded={menuTipo} onClick={() => setMenuTipo((m) => !m)}>
                      <Icon nombre={ICONO[tipo]} />{EN_SINGULAR[tipo]}<Icon nombre="abajo" />
                    </button>
                    {menuTipo && (
                      <div className="menu-tipo-c" role="menu">
                        {tipos.map((c) => (
                          <button key={c} type="button" role="menuitemradio" aria-checked={tipo === c} className={`tipo-${TIPO_CSS[c]}`} onClick={() => { setTipo(c); setMenuTipo(false); }}>
                            <Icon nombre={ICONO[c]} /><span>{EN_SINGULAR[c]}<small>{AYUDA[c].titulo}</small></span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                {equipo && (
                  <div className="cambiar-quien" role="group" aria-label="Publicar y comentar como">
                    <button type="button" aria-pressed={!comoEquipo} onClick={() => setComoEquipo(false)}><Avatar autor={yo} chico /><span>Tú</span></button>
                    <button type="button" aria-pressed={comoEquipo} onClick={() => setComoEquipo(true)}><Avatar autor={EQUIPO} chico /><span>Equipo</span></button>
                  </div>
                )}
              </div>
              <input name="titulo" className="titulo-c" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={200} placeholder={AYUDA[tipo].titulo} autoComplete="off" aria-label="Título de tu publicación" />
              <textarea name="texto" className="texto-c" value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={5000} placeholder={AYUDA[tipo].texto} aria-label="Texto de tu publicación" />
              <Borrador a={adj} />
              <div className="pie-c">
                <BotonesAdjuntar a={adj} clases={clases} />
                <span className="contador-c">{texto.length} / 5000</span>
                <button type="button" className="cancelar-c" onClick={cerrar}>Cancelar</button>
                <button type="submit" className="btn" disabled={ocupado || !titulo.trim() || adj.preparando}><Icon nombre="enviar" /> {ocupado ? "Publicando…" : "Publicar"}</button>
              </div>
              {(aviso || avisoEnvio) && <p className="aviso-c" role="alert">{avisoEnvio || aviso}</p>}
            </form>
          )}
          {visibles.map((p) => <Post key={p.id} p={p} comoEquipo={equipo && comoEquipo} maestro={maestro} yo={yo} clases={clases} />)}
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
