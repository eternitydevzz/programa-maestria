"use client";
// Archivos de la clase (hasta 50 MB cada uno). Se guardan al momento: el navegador sube el archivo directo a
// Storage con una URL firmada (prepararSubida) y después registrarArchivo crea la fila. Borrar pide confirmarlo aquí
// mismo (sin ventanas del navegador).
import { useState } from "react";
import { borrarArchivo, prepararSubida, registrarArchivo, type ArchivoEditor } from "@/lib/acciones/editor-clase";
import { MAX_ARCHIVO } from "@/lib/contenido/editor";

const tamano = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1).replace(".", ",")} MB`);

// PUT con progreso (fetch no da el progreso de subida)
function subir(url: string, archivo: File, alProgreso: (pct: number) => void): Promise<boolean> {
  return new Promise((ok) => {
    const x = new XMLHttpRequest();
    x.open("PUT", url);
    x.setRequestHeader("content-type", archivo.type || "application/octet-stream");
    x.setRequestHeader("x-upsert", "false");
    x.upload.onprogress = (e) => e.lengthComputable && alProgreso(Math.round((e.loaded / e.total) * 100));
    x.onload = () => ok(x.status >= 200 && x.status < 300);
    x.onerror = () => ok(false);
    x.send(archivo);
  });
}

export function EditorArchivos({ claseId, inicial, alCambiar }: { claseId: string; inicial: ArchivoEditor[]; alCambiar: (a: ArchivoEditor[]) => void }) {
  const [lista, setLista] = useState(inicial);
  const [subiendo, setSubiendo] = useState<{ nombre: string; pct: number } | null>(null);
  const [aviso, setAviso] = useState("");
  const [borrando, setBorrando] = useState<string | null>(null);
  const poner = (l: ArchivoEditor[]) => { setLista(l); alCambiar(l); };

  const elegir = async (archivo: File | undefined) => {
    if (!archivo) return;
    setAviso("");
    if (archivo.size > MAX_ARCHIVO) return setAviso("Ese archivo pasa de 50 MB.");
    setSubiendo({ nombre: archivo.name, pct: 0 });
    const p = await prepararSubida(claseId, { nombre: archivo.name, tipo: archivo.type, tamano: archivo.size }).catch(() => null);
    if (!p?.ok) { setSubiendo(null); return setAviso(p ? p.error.mensaje : "Sin conexión. Inténtalo de nuevo."); }
    const subido = await subir(p.datos.url, archivo, (pct) => setSubiendo({ nombre: archivo.name, pct }));
    if (!subido) { setSubiendo(null); return setAviso("No se pudo subir el archivo. Inténtalo de nuevo."); }
    const r = await registrarArchivo(claseId, p.datos.ruta, archivo.name).catch(() => null);
    setSubiendo(null);
    if (!r?.ok) return setAviso(r ? r.error.mensaje : "Sin conexión. Inténtalo de nuevo.");
    poner([...lista, r.datos]);
  };

  const borrar = async (id: string) => {
    setBorrando(null);
    const r = await borrarArchivo(id).catch(() => null);
    if (!r?.ok) return setAviso(r ? r.error.mensaje : "Sin conexión. Inténtalo de nuevo.");
    poner(lista.filter((a) => a.id !== id));
  };

  return (
    <div className="ed-campos">
      {!lista.length && <p className="ayuda-ed">Sin archivos: el bloque no sale en la clase.</p>}
      {lista.map((a) => (
        <div key={a.id} className="ed-archivo">
          <div><b>{a.nombre}</b><br /><small>{a.tipo} · {tamano(a.tamano)}</small></div>
          <span className="fila-botones">
            <a className="btn-sec peque" href={`/api/archivos/${a.id}`}>Descargar</a>
            {borrando === a.id ? (
              <>
                <button type="button" className="btn peque" onClick={() => borrar(a.id)}>Sí, borrar</button>
                <button type="button" className="btn-sec peque" onClick={() => setBorrando(null)}>No</button>
              </>
            ) : (
              <button type="button" className="btn-sec peque" onClick={() => setBorrando(a.id)}>Borrar</button>
            )}
          </span>
        </div>
      ))}
      <label className={`subida${subiendo ? " activa" : ""}`}>
        <input type="file" disabled={Boolean(subiendo)} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; void elegir(f); }} />
        {subiendo ? (
          <>
            <b>Subiendo {subiendo.nombre} · {subiendo.pct} %</b>
            <span className="barra-ed"><i style={{ width: `${subiendo.pct}%` }} /></span>
          </>
        ) : (
          <><b>Elige un archivo para subirlo</b><span>PDF, plantillas, imágenes… hasta 50 MB. Se guarda al momento.</span></>
        )}
      </label>
      {aviso && <p className="aviso-ed" role="alert">{aviso}</p>}
    </div>
  );
}
