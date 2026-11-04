"use client";
// Adjuntos de la Comunidad (Cristian, 4 nov): hasta 4 imágenes, una clase y un enlace, al publicar y al comentar.
// useAdjuntos guarda lo elegido; BotonesAdjuntar y Borrador lo eligen y lo enseñan antes de enviar; VerAdjuntos lo pinta ya
// publicado (las imágenes, firmadas; la clase, con su módulo; el enlace, con su dominio, y academy no lo visita).
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";
import { Modal } from "@/components/ui/Modal";
import { comprimirImagen, ENVIO_MAX_BYTES } from "@/lib/comunidad/comprimir";
import { MAX_IMAGENES, type Adjuntos, type ClaseElegible } from "@/lib/comunidad/comunidad";

type Imagen = { archivo: File; vista: string };

export function useAdjuntos() {
  const [imagenes, setImagenes] = useState<Imagen[]>([]);
  const [clase, setClase] = useState<ClaseElegible | null>(null);
  const [enlace, setEnlace] = useState<string | null>(null);   // null = sin campo de enlace
  const [aviso, setAviso] = useState("");
  const [preparando, setPreparando] = useState(false);
  // Las vistas previas son URLs del navegador: se liberan al quitarlas o al salir
  const vivas = useRef<string[]>([]);
  useEffect(() => () => vivas.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const anadir = async (lista: FileList | null) => {
    if (!lista?.length) return;
    setAviso("");
    const hueco = MAX_IMAGENES - imagenes.length;
    if (hueco <= 0) return setAviso(`Como mucho ${MAX_IMAGENES} imágenes.`);
    setPreparando(true);
    const nuevas: Imagen[] = [];
    for (const f of [...lista].slice(0, hueco)) {
      const reducida = await comprimirImagen(f);
      if (!reducida) { setAviso("Una de las imágenes no se pudo leer. Usa JPG, PNG o WebP."); continue; }
      const vista = URL.createObjectURL(reducida);
      vivas.current.push(vista);
      nuevas.push({ archivo: reducida, vista });
    }
    setPreparando(false);
    if (lista.length > hueco) setAviso(`Como mucho ${MAX_IMAGENES} imágenes: se han añadido las primeras.`);
    setImagenes((v) => [...v, ...nuevas]);
  };
  const quitar = (i: number) => setImagenes((v) => {
    URL.revokeObjectURL(v[i]!.vista);
    return v.filter((_, j) => j !== i);
  });
  const vaciar = () => {
    imagenes.forEach((x) => URL.revokeObjectURL(x.vista));
    setImagenes([]); setClase(null); setEnlace(null); setAviso("");
  };
  const peso = imagenes.reduce((s, x) => s + x.archivo.size, 0);
  // Lo que se manda al servidor: los datos y, aparte, las imágenes en un FormData
  const paraEnviar = () => {
    if (peso > ENVIO_MAX_BYTES) return { error: "Las imágenes pesan demasiado juntas. Quita alguna e inténtalo de nuevo." } as const;
    const form = new FormData();
    imagenes.forEach((x) => form.append("imagenes", x.archivo));
    return { datos: { claseId: clase?.id ?? null, enlace: enlace?.trim() || null }, archivos: imagenes.length ? form : undefined } as const;
  };
  const hay = imagenes.length > 0 || clase !== null || Boolean(enlace?.trim());
  return { imagenes, clase, enlace, aviso, preparando, hay, anadir, quitar, setClase, setEnlace, vaciar, paraEnviar };
}
export type EstadoAdjuntos = ReturnType<typeof useAdjuntos>;

// Los 3 botones: imagen, clase y enlace. El selector de clases busca por título o por módulo.
export function BotonesAdjuntar({ a, clases, chico }: { a: EstadoAdjuntos; clases: ClaseElegible[]; chico?: boolean }) {
  const archivo = useRef<HTMLInputElement>(null);
  const [eligiendo, setEligiendo] = useState(false);
  const [busca, setBusca] = useState("");
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!eligiendo) return;
    const fuera = (e: MouseEvent) => { if (!caja.current?.contains(e.target as Node)) setEligiendo(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setEligiendo(false); };
    document.addEventListener("mousedown", fuera); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", fuera); document.removeEventListener("keydown", esc); };
  }, [eligiendo]);
  const filtradas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return (q ? clases.filter((c) => `${c.titulo} ${c.etiqueta}`.toLowerCase().includes(q)) : clases).slice(0, 60);
  }, [busca, clases]);
  return (
    <div className={`adjuntar-c${chico ? " chico" : ""}`} ref={caja}>
      <input ref={archivo} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { a.anadir(e.target.files); e.target.value = ""; }} />
      <button type="button" title="Añadir imágenes" aria-label="Añadir imágenes" disabled={a.imagenes.length >= MAX_IMAGENES || a.preparando} onClick={() => archivo.current?.click()}><Icon nombre="imagen" /></button>
      {clases.length > 0 && <button type="button" title="Enlazar una clase" aria-label="Enlazar una clase" aria-expanded={eligiendo} onClick={() => setEligiendo((v) => !v)}><Icon nombre="classroom" /></button>}
      <button type="button" title="Añadir un enlace" aria-label="Añadir un enlace" aria-pressed={a.enlace !== null} onClick={() => a.setEnlace(a.enlace === null ? "" : null)}><Icon nombre="enlace" /></button>
      {eligiendo && (
        <div className="elegir-clase-c" role="dialog" aria-label="Elegir una clase">
          <input autoFocus value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Busca una clase…" aria-label="Buscar una clase" />
          <div className="lista-clases-c">
            {filtradas.map((c) => (
              <button key={c.id} type="button" onClick={() => { a.setClase(c); setEligiendo(false); setBusca(""); }}>
                <small>{c.etiqueta}</small>{c.titulo}
              </button>
            ))}
            {!filtradas.length && <p className="vacio-c">No hay clases con ese nombre.</p>}
          </div>
        </div>
      )}
    </div>
  );
}

// Lo elegido, antes de enviar: miniaturas con ✕, la clase y el campo del enlace
export function Borrador({ a }: { a: EstadoAdjuntos }) {
  if (!a.imagenes.length && !a.clase && a.enlace === null && !a.aviso && !a.preparando) return null;
  return (
    <div className="borrador-c">
      {(a.imagenes.length > 0 || a.preparando) && (
        <div className="miniaturas-c">
          {a.imagenes.map((x, i) => (
            <span key={x.vista}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={x.vista} alt="" />
              <button type="button" aria-label="Quitar esta imagen" onClick={() => a.quitar(i)}>×</button>
            </span>
          ))}
          {a.preparando && <span className="cargando-c">Preparando…</span>}
        </div>
      )}
      {a.clase && (
        <div className="chip-adjunto-c"><Icon nombre="classroom" /><span><small>{a.clase.etiqueta}</small>{a.clase.titulo}</span><button type="button" aria-label="Quitar la clase" onClick={() => a.setClase(null)}>×</button></div>
      )}
      {a.enlace !== null && (
        <div className="chip-adjunto-c enlace"><Icon nombre="enlace" /><input autoFocus value={a.enlace} onChange={(e) => a.setEnlace(e.target.value)} placeholder="https://…" inputMode="url" maxLength={500} aria-label="Enlace" /><button type="button" aria-label="Quitar el enlace" onClick={() => a.setEnlace(null)}>×</button></div>
      )}
      {a.aviso && <p className="aviso-c" role="alert">{a.aviso}</p>}
    </div>
  );
}

// Ya publicado: las imágenes en cuadrícula (1 a 4; se amplían al tocarlas), la tarjeta de la clase y la del enlace
export function VerAdjuntos({ adjuntos }: { adjuntos?: Adjuntos }) {
  const [grande, setGrande] = useState<string | null>(null);
  if (!adjuntos || (!adjuntos.imagenes.length && !adjuntos.clase && !adjuntos.enlace)) return null;
  const { imagenes, clase, enlace } = adjuntos;
  return (
    <>
      {imagenes.length > 0 && (
        <div className={`galeria-c n${imagenes.length}`}>
          {imagenes.map((src) => (
            <button key={src} type="button" onClick={() => setGrande(src)} aria-label="Ver la imagen en grande">
              {/* URL firmada de 1 hora del bucket privado (como las fotos): sin next/image */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
      {clase && (
        <Link className="adj-clase-c" href={clase.href}>
          <span className="mini"><Icon nombre="play" /></span>
          <span><small>{clase.etiqueta}</small><b>{clase.titulo}</b></span>
          <Icon nombre="derecha" />
        </Link>
      )}
      {enlace && (
        <a className="adj-enlace-c" href={enlace.url} target="_blank" rel="noopener noreferrer nofollow ugc">
          <span className="dominio"><Icon nombre="enlace" />{enlace.dominio}</span>
          <b>{enlace.url}</b>
        </a>
      )}
      {/* A body con createPortal: dentro de la tarjeta de cristal (backdrop-filter) el popup quedaría atrapado en ella */}
      {grande && createPortal(
        <Modal abierto onCerrar={() => setGrande(null)} ancho>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="imagen-grande-c" src={grande} alt="" />
        </Modal>,
        document.body,
      )}
    </>
  );
}
