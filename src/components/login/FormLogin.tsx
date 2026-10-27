"use client";
// Formulario de acceso: envía email y contraseña a /api/login y, si son correctos, entra a la plataforma.
import { useState, type FormEvent } from "react";
import { Icon } from "@/components/Icon";

export function FormLogin() {
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [verClave, setVerClave] = useState(false);

  const entrar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    setError("");
    setEnviando(true);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: datos.get("email"),
          clave: datos.get("clave"),
          desde: new URLSearchParams(window.location.search).get("desde"),
        }),
      });
      const cuerpo = (await res.json().catch(() => ({}))) as { destino?: string; error?: string };
      if (!res.ok || !cuerpo.destino) {
        setError(cuerpo.error ?? "No se pudo entrar. Inténtalo de nuevo.");
        setEnviando(false);
        return;
      }
      // Carga completa para que la nueva cookie de sesión acompañe a todas las peticiones
      window.location.assign(cuerpo.destino);
    } catch {
      setError("Sin conexión. Revisa tu internet e inténtalo de nuevo.");
      setEnviando(false);
    }
  };

  return (
    <form className="login-form" onSubmit={entrar}>
      <label>
        <span>Email</span>
        <input name="email" type="email" autoComplete="username" required maxLength={200} placeholder="tu@email.com" />
      </label>
      <label>
        <span>Contraseña</span>
        <div className="login-clave">
          <input name="clave" type={verClave ? "text" : "password"} autoComplete="current-password" required maxLength={200} placeholder="••••••••" />
          <button type="button" onClick={() => setVerClave(!verClave)} aria-pressed={verClave}>
            {verClave ? "Ocultar" : "Ver"}
          </button>
        </div>
      </label>
      <p className="login-error" role="alert" aria-live="polite">
        {error}
      </p>
      <button type="submit" className="btn" disabled={enviando}>
        {enviando ? "Entrando…" : "Entrar"} {!enviando && <Icon nombre="derecha" />}
      </button>
    </form>
  );
}
