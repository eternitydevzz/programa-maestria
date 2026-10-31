"use client";
// Feed de la comunidad estilo Skool: escribir, filtrar por categoría y dar "me gusta" (estado local de demo).
import Link from "next/link";
import { useState, type CSSProperties, type FormEvent } from "react";
import { Icon } from "@/components/Icon";
import { CATEGORIAS, type Autor, type Categoria, type Publicacion } from "@/lib/demo";

const YO: Autor = { nombre: "Jose Gomez", iniciales: "JG", nivel: 3, color: "#0070f8" };

export function Avatar({ autor, chico }: { autor: Autor; chico?: boolean }) {
  return (
    <span className={`av${chico ? " chico" : ""}`} style={{ "--av": autor.color } as CSSProperties} title={autor.nombre}>
      {autor.iniciales}
      {!chico && <i className="nv">{autor.nivel}</i>}
    </span>
  );
}

function Post({ p, meGusta, onMeGusta }: { p: Publicacion; meGusta: boolean; onMeGusta: () => void }) {
  return (
    <article className={`post glass aparece${p.fijada ? " fijada" : ""}`}>
      <div className="post-cab">
        <Avatar autor={p.autor} />
        <div>
          <strong>
            {p.autor.nombre} {p.autor.rol && <span className="rol">{p.autor.rol}</span>}
          </strong>
          <small>
            {p.hace} · {p.categoria}
          </small>
        </div>
        {p.fijada && (
          <span className="pin">
            <Icon nombre="pin" /> FIJADA
          </span>
        )}
      </div>
      <h3>{p.titulo}</h3>
      <p>{p.texto}</p>
      {p.clase && (
        <Link href={p.clase.href} className="post-clase">
          <Icon nombre="classroom" /> {p.clase.etiqueta}
        </Link>
      )}
      <div className="post-pie">
        <button type="button" className={`reaccion${meGusta ? " activa" : ""}`} onClick={onMeGusta} aria-pressed={meGusta}>
          <Icon nombre="corazon" /> {p.likes + (meGusta ? 1 : 0)}
        </button>
        <span className="reaccion">
          <Icon nombre="comunidad" /> {p.comentarios}
        </span>
        {p.quienesComentan.length > 0 && (
          <span className="apilados">
            <div>
              {p.quienesComentan.map((a) => (
                <Avatar key={a.nombre} autor={a} chico />
              ))}
            </div>
            Último comentario {p.hace}
          </span>
        )}
      </div>
    </article>
  );
}

export function Feed({ iniciales }: { iniciales: Publicacion[] }) {
  const [posts, setPosts] = useState(iniciales);
  const [filtro, setFiltro] = useState<Categoria | null>(null);
  const [meGusta, setMeGusta] = useState<string[]>([]);
  const [abierto, setAbierto] = useState(false);

  const visibles = posts.filter((p) => filtro === null || p.categoria === filtro);
  const alternarMeGusta = (id: string) =>
    setMeGusta((actual) => (actual.includes(id) ? actual.filter((x) => x !== id) : [...actual, id]));

  const publicar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const titulo = String(datos.get("titulo") ?? "").trim();
    if (!titulo) return;
    const nueva: Publicacion = {
      id: `nueva-${posts.length}`,
      autor: YO,
      hace: "ahora",
      categoria: (datos.get("categoria") as Categoria) ?? "General",
      titulo,
      texto: String(datos.get("texto") ?? "").trim(),
      likes: 0,
      comentarios: 0,
      quienesComentan: [],
    };
    const [fijadas, resto] = [posts.filter((p) => p.fijada), posts.filter((p) => !p.fijada)];
    setPosts([...fijadas, nueva, ...resto]);
    setFiltro(null);
    setAbierto(false);
    e.currentTarget.reset();
  };

  return (
    <div>
      <form className="composer glass" onSubmit={publicar}>
        <div className="composer-fila">
          <Avatar autor={YO} />
          <input name="titulo" placeholder="Escribe algo, Jose…" onFocus={() => setAbierto(true)} autoComplete="off" />
        </div>
        {abierto && (
          <>
            <textarea name="texto" placeholder="Cuenta tu avance, tu duda o tu victoria" />
            <div className="composer-pie">
              <select name="categoria" defaultValue="General" aria-label="Categoría">
                {CATEGORIAS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" className="btn-sec" onClick={() => setAbierto(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn">
                  <Icon nombre="enviar" /> Publicar
                </button>
              </div>
            </div>
          </>
        )}
      </form>

      <div className="chips com-filtros">
        <button type="button" className="chip" aria-pressed={filtro === null} onClick={() => setFiltro(null)}>
          Todas<span>{posts.length}</span>
        </button>
        {CATEGORIAS.map((c) => (
          <button type="button" key={c} className="chip" aria-pressed={filtro === c} onClick={() => setFiltro(c)}>
            {c}
            <span>{posts.filter((p) => p.categoria === c).length}</span>
          </button>
        ))}
      </div>

      {visibles.map((p) => (
        <Post key={p.id} p={p} meGusta={meGusta.includes(p.id)} onMeGusta={() => alternarMeGusta(p.id)} />
      ))}
    </div>
  );
}
