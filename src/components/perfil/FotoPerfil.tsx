"use client";
// Foto de perfil. Antes de enviarla, el navegador la reduce a 1024 px en webp: así nunca pasa del límite de
// tamaño de una petición. El servidor vuelve a comprobarlo todo (no se fía de esto).
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { subirFoto } from "@/lib/acciones/perfil";

async function reducir(f: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(f);
    const k = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.round(bmp.width * k);
    lienzo.height = Math.round(bmp.height * k);
    lienzo.getContext("2d")?.drawImage(bmp, 0, 0, lienzo.width, lienzo.height);
    const blob = await new Promise<Blob | null>((r) => lienzo.toBlob(r, "image/webp", 0.9));
    return blob ? new File([blob], "foto.webp", { type: "image/webp" }) : f;
  } catch {
    return f; // si el navegador no la sabe leer, que decida el servidor
  }
}

// recargar: al guardarla, vuelve a pedir la página (la pantalla «Pon tu foto» deja pasar en cuanto hay foto; 4 nov)
export function FotoPerfil({ url, iniciales, recargar }: { url: string | null; iniciales: string; recargar?: boolean }) {
  const [estado, accion, enviando] = useActionState(subirFoto, null);
  const [preparando, setPreparando] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);
  const router = useRouter();
  useEffect(() => {
    if (recargar && estado?.ok) router.refresh();
  }, [estado, recargar, router]);

  async function elegir(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setPreparando(true);
    const datos = new FormData();
    datos.set("foto", await reducir(f));
    setPreparando(false);
    startTransition(() => accion(datos));
    e.target.value = "";
  }

  return (
    <div className="foto-perfil">
      <span className="foto-grande">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="Tu foto de perfil" />
        ) : (
          iniciales
        )}
      </span>
      <div>
        <button type="button" className="btn-sec" disabled={enviando || preparando} onClick={() => entrada.current?.click()}>
          {enviando || preparando ? "Subiendo…" : url ? "Cambiar foto" : "Subir foto"}
        </button>
        <input ref={entrada} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={elegir} />
        <small>JPG, PNG o WebP, hasta 5 MB.</small>
        {estado && !estado.ok && <p className="error" role="alert">{estado.error.mensaje}</p>}
        {estado?.ok && <p className="ok" role="status">Foto guardada.</p>}
      </div>
    </div>
  );
}
