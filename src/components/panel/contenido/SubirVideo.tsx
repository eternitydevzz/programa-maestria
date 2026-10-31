"use client";
// Subir el vídeo de una clase a Bunny (plan §5.17.3). Pide la firma a /api/bunny/subida y sube el archivo directo a
// Bunny con TUS (se puede reanudar si se corta). Al terminar pone el ID en el campo; se guarda con «Guardar».
import { useRef, useState } from "react";

type Firma = { ok: true; videoId: string; libreria: string; firma: string; expira: number };
type Estado = { tipo: "libre" } | { tipo: "subiendo"; pct: number } | { tipo: "hecho" } | { tipo: "error"; mensaje: string };

export function SubirVideo({ titulo, alSubido }: { titulo: string; alSubido: (videoId: string) => void }) {
  const [estado, setEstado] = useState<Estado>({ tipo: "libre" });
  const entrada = useRef<HTMLInputElement>(null);

  async function subir(archivo: File) {
    setEstado({ tipo: "subiendo", pct: 0 });
    try {
      const r = await fetch("/api/bunny/subida", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ titulo }) });
      const f = (await r.json().catch(() => ({}))) as Firma | { ok?: false; mensaje?: string };
      if (!r.ok || !("videoId" in f)) throw new Error(("mensaje" in f && f.mensaje) || "No se pudo preparar la subida.");
      const { Upload } = await import("tus-js-client");
      await new Promise<void>((resolver, rechazar) => {
        const subida = new Upload(archivo, {
          endpoint: "https://video.bunnycdn.com/tusupload",
          retryDelays: [0, 3000, 5000, 10000, 20000, 60000],
          headers: { AuthorizationSignature: f.firma, AuthorizationExpire: String(f.expira), VideoId: f.videoId, LibraryId: f.libreria },
          metadata: { filetype: archivo.type, title: titulo },
          onProgress: (subido, total) => setEstado({ tipo: "subiendo", pct: total ? Math.round((subido / total) * 100) : 0 }),
          onError: (e) => rechazar(e),
          onSuccess: () => resolver(),
        });
        subida.findPreviousUploads().then((previas) => { if (previas[0]) subida.resumeFromPreviousUpload(previas[0]); subida.start(); });
      });
      alSubido(f.videoId);
      setEstado({ tipo: "hecho" });
    } catch (e) {
      setEstado({ tipo: "error", mensaje: e instanceof Error ? e.message : "La subida falló." });
    } finally {
      if (entrada.current) entrada.current.value = "";
    }
  }

  return (
    <div className="campo-ed">
      <span>Subir el vídeo a Bunny</span>
      <input ref={entrada} type="file" accept="video/*" disabled={estado.tipo === "subiendo"} aria-label="Elegir el archivo de vídeo"
        onChange={(e) => { const a = e.target.files?.[0]; if (a) void subir(a); }} />
      {estado.tipo === "subiendo" && <p className="ayuda-ed" role="status">Subiendo… {estado.pct} % (no cierres esta pestaña)</p>}
      {estado.tipo === "hecho" && <p className="ayuda-ed" role="status">Subido. Pulsa «Guardar» para que la clase lo use. Bunny tarda unos minutos en procesarlo.</p>}
      {estado.tipo === "error" && <p className="login-error" role="alert">{estado.mensaje}</p>}
    </div>
  );
}
