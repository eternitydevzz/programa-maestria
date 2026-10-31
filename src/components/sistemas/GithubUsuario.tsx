"use client";
// «Tu usuario de GitHub» arriba de Sistemas (plan §7.7): se guarda y se enseña su estado. La invitación automática a los 9
// repos llega en la Fase C; hasta entonces el estado es «Guardado: te invitaremos…».
import { useActionState } from "react";
import { guardarGithub } from "@/lib/acciones/github";

const ESTADO: Record<string, [string, string]> = {
  sin_pedir: ["Guardado", "Te invitamos a los repos de los sistemas en cuanto activemos el acceso. Te llega un email."],
  invitado: ["Invitación enviada", "Acepta la invitación que te llegó de GitHub para ver los repos."],
  dentro: ["Dentro", "Ya tienes acceso a los repos de los sistemas."],
  sacado: ["Sin acceso", "Tu acceso a los repos está pausado."],
};

export function GithubUsuario({ usuario, estado }: { usuario: string | null; estado: string }) {
  const [r, guardar, guardando] = useActionState(guardarGithub, null);
  const actual = r?.ok ? r.datos.usuario : usuario;
  const [etq, texto] = ESTADO[estado] ?? ESTADO.sin_pedir;
  return (
    <form action={guardar} className="github glass" id="github">
      <div className="gh-txt">
        <span className="mono">Acceso a los repos</span>
        <label className="campo">Tu usuario de GitHub
          <input name="usuario" defaultValue={actual ?? ""} placeholder="tu-usuario" maxLength={60} autoComplete="username" />
        </label>
        <p>{actual ? <><span className={`tipo ${estado === "dentro" ? "verde" : estado === "sacado" ? "gris" : ""}`}>{etq}</span> @{actual} · {texto}</> : "Escríbelo para recibir acceso a los repos privados de los Sistemas."}</p>
        {r && !r.ok && <p className="gh-error" role="alert">{r.error.mensaje}</p>}
      </div>
      <button type="submit" className="btn-sec" disabled={guardando}>{guardando ? "Guardando…" : actual ? "Cambiar" : "Guardar"}</button>
    </form>
  );
}
