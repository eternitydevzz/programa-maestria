"use client";
// Perfil → tus datos (maquetas/perfil.html): foto, nombre, «¿Cómo te llamamos?» (Mago / Maga, se guarda al pulsar),
// WhatsApp y email (solo lectura). Cambiar contraseña, cambiar email y volver a ver la bienvenida, debajo.
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition, type ReactNode } from "react";
import { guardarTratamiento, verBienvenidaOtraVez } from "@/lib/acciones/niveles";
import { guardarDatos } from "@/lib/acciones/perfil-datos";
import { CambiarEmail } from "@/components/perfil/CambiarEmail";
import { CambiarClave } from "./CambiarClave";

type Props = { foto: ReactNode; nombre: string; email: string; whatsapp: string | null; tratamiento: "masculino" | "femenino" | null; alta: string; alumno: boolean };

export function DatosPerfil({ foto, nombre, email, whatsapp, tratamiento, alta, alumno }: Props) {
  const router = useRouter();
  const [r, guardar, guardando] = useActionState(guardarDatos, null);
  const [trato, setTrato] = useState(tratamiento);
  const [avisoTrato, setAvisoTrato] = useState("");
  const [pendiente, empezar] = useTransition();

  const elegir = (t: "masculino" | "femenino") => {
    const antes = trato;
    setTrato(t);
    empezar(async () => {
      const x = await guardarTratamiento(t);
      if (!x.ok) { setTrato(antes); setAvisoTrato(x.error.mensaje); } else setAvisoTrato("Guardado ✓");
    });
  };
  const bienvenida = () => empezar(async () => {
    const x = await verBienvenidaOtraVez();
    if (x.ok) router.refresh();
  });

  return (
    <section className="t glass forma" id="datos">
      <div className="cara">
        {foto}
        <div><b>{nombre}</b><p>Alta el {alta}</p></div>
      </div>
      <form action={guardar} className="forma">
        <label className="campo">Nombre<input name="nombre" defaultValue={nombre} autoComplete="name" required minLength={2} maxLength={80} /></label>
        {alumno && (
          <div className="campo">
            <span>¿Cómo te llamamos?</span>
            <div className="seg" role="group" aria-label="Mago o Maga">
              <button type="button" aria-pressed={trato === "masculino"} onClick={() => elegir("masculino")} disabled={pendiente}>Mago</button>
              <button type="button" aria-pressed={trato === "femenino"} onClick={() => elegir("femenino")} disabled={pendiente}>Maga</button>
            </div>
            {avisoTrato && <small role="status">{avisoTrato}</small>}
          </div>
        )}
        <div className="dos-c">
          <label className="campo">WhatsApp<input name="whatsapp" type="tel" defaultValue={whatsapp ?? ""} autoComplete="tel" placeholder="+34 600 000 000" /></label>
          <label className="campo">Email<input value={email} readOnly aria-readonly="true" /></label>
        </div>
        <div className="fila-botones">
          <button type="submit" className="btn" disabled={guardando}>{guardando ? "Guardando…" : "Guardar cambios"}</button>
          {r?.ok && <span className="tipo verde" role="status">Guardado ✓</span>}
          {r && !r.ok && <p className="panel-aviso" role="alert">{r.error.mensaje}</p>}
        </div>
      </form>
      <CambiarClave />
      <CambiarEmail />
      {alumno && <button type="button" className="enlace" onClick={bienvenida} disabled={pendiente}>Ver la bienvenida otra vez →</button>}
    </section>
  );
}
