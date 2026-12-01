"use client";
// Formularios de acceso con Server Actions (useActionState). Campos de 16 px para que el iPhone no haga zoom.
import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Icon } from "@/components/Icon";
import { crearClave, entrar, recuperarClave, reenviarCodigo, solicitarAcceso, verificarCodigo } from "@/lib/acciones/acceso";
import type { Resultado } from "@/lib/validacion";

function Error({ r }: { r: Resultado<unknown> | null }) {
  return (
    <p className="login-error" role="alert" aria-live="polite">
      {r && !r.ok ? r.error.mensaje : ""}
    </p>
  );
}

function CampoClave({ nombre, etiqueta, auto }: { nombre: string; etiqueta: string; auto: string }) {
  const [ver, setVer] = useState(false);
  return (
    <label>
      <span>{etiqueta}</span>
      <div className="login-clave">
        <input name={nombre} type={ver ? "text" : "password"} autoComplete={auto} required minLength={auto === "new-password" ? 10 : 1} maxLength={200} />
        <button type="button" onClick={() => setVer(!ver)} aria-pressed={ver}>
          {ver ? "Ocultar" : "Ver"}
        </button>
      </div>
    </label>
  );
}

export function FormEntrar({ desde }: { desde?: string }) {
  const [r, accion, enviando] = useActionState(entrar, null);
  return (
    <form className="login-form" action={accion}>
      <input type="hidden" name="desde" value={desde ?? ""} />
      <label>
        <span>Email</span>
        <input name="email" type="email" autoComplete="username" required maxLength={200} placeholder="tu@email.com" />
      </label>
      <CampoClave nombre="clave" etiqueta="Contraseña" auto="current-password" />
      <Error r={r} />
      <button type="submit" className="btn" disabled={enviando}>
        {enviando ? "Entrando…" : "Entrar"} {!enviando && <Icon nombre="derecha" />}
      </button>
      <div className="login-enlaces">
        <Link href="/recuperar">¿Olvidaste tu contraseña?</Link>
        <Link href="/solicitar-acceso">Solicitar acceso</Link>
      </div>
    </form>
  );
}

// Solicitar acceso en dos pasos: datos → código de 6 cifras → «Recibimos tu solicitud»
export function FormSolicitar() {
  const [r, accion, enviando] = useActionState(solicitarAcceso, null);
  // Hora en que se abrió el formulario (antibots): se pone en el navegador, no al generar la página
  const abiertoEn = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (abiertoEn.current) abiertoEn.current.value = String(Date.now());
  }, []);
  // Con onSubmit y no con action={…}: React vacía el formulario tras cada action y el alumno perdía lo escrito (mejora 6, 1 dic)
  const enviar = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    startTransition(() => accion(datos));
  };
  // Siempre la pantalla del código, también si el email ya tiene cuenta (le llega el email 24; Cristian, 1 nov)
  if (r?.ok) return <FormCodigo solicitudId={r.datos.solicitudId} email={r.datos.email} />;
  return (
    <form className="login-form" onSubmit={enviar}>
      {/* Sin defaultValue: con defaultValue="" React volvía a poner "" en cada render y el reintento salía como robot (1 dic) */}
      <input type="hidden" name="t" ref={abiertoEn} />
      {/* Campo trampa: las personas no lo ven; los bots lo rellenan */}
      <input name="web" tabIndex={-1} autoComplete="off" aria-hidden="true" className="trampa" />
      <label>
        <span>Nombre y apellido</span>
        <input name="nombre" autoComplete="name" required minLength={2} maxLength={80} />
      </label>
      <label>
        <span>Email</span>
        <input name="email" type="email" autoComplete="email" required maxLength={200} placeholder="tu@email.com" />
      </label>
      <label>
        <span>
          WhatsApp <small>(opcional)</small>
        </span>
        <input name="whatsapp" type="tel" autoComplete="tel" maxLength={25} placeholder="+34 600 000 000" />
      </label>
      <Error r={r} />
      <button type="submit" className="btn" disabled={enviando}>
        {enviando ? "Enviando…" : "Solicitar acceso"} {!enviando && <Icon nombre="derecha" />}
      </button>
      <div className="login-enlaces">
        <Link href="/login">Ya tengo cuenta</Link>
        <Link href="/planes">Ver los planes</Link>
      </div>
    </form>
  );
}

function FormCodigo({ solicitudId, email }: { solicitudId: string; email: string }) {
  const [r, accion, enviando] = useActionState(verificarCodigo, null);
  const [aviso, setAviso] = useState("");
  const [reenviando, empezar] = useTransition();
  if (r?.ok) {
    return (
      <div className="login-ok" role="status">
        <span className="login-ok-icono">
          <Icon nombre="check" />
        </span>
        <strong>Recibimos tu solicitud</strong>
        <p>Te escribimos al email cuando esté aprobada.</p>
      </div>
    );
  }
  const reenviar = () =>
    empezar(async () => {
      const res = await reenviarCodigo(solicitudId);
      setAviso(res.ok ? "Te enviamos un código nuevo." : res.error.mensaje);
    });
  return (
    <form className="login-form" action={accion}>
      <p className="login-nota">
        Escribe el código de 6 cifras que te enviamos a <b>{email}</b>. Caduca en 15 minutos.
      </p>
      <input type="hidden" name="solicitudId" value={solicitudId} />
      <label>
        <span>Código</span>
        <input name="codigo" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required className="login-codigo" placeholder="000000" />
      </label>
      <Error r={r} />
      <button type="submit" className="btn" disabled={enviando}>
        {enviando ? "Comprobando…" : "Comprobar código"} {!enviando && <Icon nombre="derecha" />}
      </button>
      <div className="login-enlaces">
        <button type="button" className="enlace" onClick={reenviar} disabled={reenviando}>
          {reenviando ? "Enviando…" : "Reenviar el código"}
        </button>
        <span role="status">{aviso}</span>
      </div>
    </form>
  );
}

export function FormCrearClave() {
  const [r, accion, enviando] = useActionState(crearClave, null);
  return (
    <form className="login-form" action={accion}>
      <CampoClave nombre="clave" etiqueta="Contraseña nueva (mínimo 10 caracteres)" auto="new-password" />
      <CampoClave nombre="repetir" etiqueta="Repítela" auto="new-password" />
      <Error r={r} />
      <button type="submit" className="btn" disabled={enviando}>
        {enviando ? "Guardando…" : "Crear contraseña y entrar"} {!enviando && <Icon nombre="derecha" />}
      </button>
    </form>
  );
}

export function FormRecuperar() {
  const [r, accion, enviando] = useActionState(recuperarClave, null);
  if (r?.ok) {
    return (
      <div className="login-ok" role="status">
        <strong>Revisa tu email</strong>
        <p>Si hay una cuenta con ese email, te llega un enlace para crear una contraseña nueva.</p>
        <Link href="/login">← Volver a entrar</Link>
      </div>
    );
  }
  return (
    <form className="login-form" action={accion}>
      <label>
        <span>Email</span>
        <input name="email" type="email" autoComplete="email" required maxLength={200} placeholder="tu@email.com" />
      </label>
      <Error r={r} />
      <button type="submit" className="btn" disabled={enviando}>
        {enviando ? "Enviando…" : "Enviar el enlace"} {!enviando && <Icon nombre="derecha" />}
      </button>
      <div className="login-enlaces">
        <Link href="/login">← Volver a entrar</Link>
      </div>
    </form>
  );
}
