"use client";
// Panel → Sistemas → «Esperan acceso a GitHub» (Cristian, 1 nov): a quién invitar a mano al equipo de los repos y el
// botón «Ya lo invité» para quitarlo de la lista. Solo el admin la ve.
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { marcarInvitadoGithub } from "@/lib/acciones/sistemas";
import type { FilaGithub } from "@/lib/sistemas/github";

export function GithubPendientes({ filas }: { filas: FilaGithub[] }) {
  const router = useRouter();
  const [aviso, setAviso] = useState("");
  const [enviando, empezar] = useTransition();
  const invitado = (id: string) => empezar(async () => {
    const r = await marcarInvitadoGithub(id);
    setAviso(r.ok ? "" : r.error.mensaje);
    if (r.ok) router.refresh();
  });
  return (
    <section className="glass panel-bloque" aria-label="Esperan acceso a GitHub">
      <h3>Esperan acceso a GitHub ({filas.length})</h3>
      {filas.length === 0 ? (
        <p className="nota">Nadie del programa completo espera acceso ahora mismo.</p>
      ) : (
        <ul className="lista-github">
          {filas.map((f) => (
            <li key={f.id}>
              <span><b>{f.nombre}</b> · {f.email}</span>
              <a href={`https://github.com/${encodeURIComponent(f.github_usuario ?? "")}`} target="_blank" rel="noreferrer">@{f.github_usuario}</a>
              <button type="button" className="btn-sec peque" disabled={enviando} onClick={() => invitado(f.id)}>Ya lo invité</button>
            </li>
          ))}
        </ul>
      )}
      <p className="login-error" role="alert">{aviso}</p>
    </section>
  );
}
