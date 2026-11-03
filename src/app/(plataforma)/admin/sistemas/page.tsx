import type { Metadata } from "next";
import { PortadaD } from "@/components/ui/PortadaD";
import { Suspense } from "react";
import { GithubPendientes } from "@/components/panel/GithubPendientes";
import { Sistemas, type FilaSistemaPanel } from "@/components/panel/Sistemas";
import { exigirRol } from "@/lib/dal";
import { esperanGithub, type FilaGithub } from "@/lib/sistemas/github";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Sistemas" };

// Editor y admin (plan §8 «Permisos»). Con la sesión: RLS «editor y admin escriben» (y leen todo, también los borradores)
async function Contenido() {
  const yo = await exigirRol("editor", "admin");
  const supabase = await clienteServidor();
  const [{ data }, alumnos] = await Promise.all([
    supabase.from("sistemas")
      .select("id, slug, titulo, resumen, nivel, plataforma, tiempo_instalacion, stack, repo_nombre, guia, estado, orden, aperturas").order("orden"),
    // Solo el admin: quién espera acceso a GitHub (sin cuentas de prueba, como el resto del panel)
    yo.rol === "admin"
      ? supabase.from("perfiles").select("id, nombre, email, plan, estado, github_usuario, github_estado")
        .eq("rol", "alumno").eq("plan", "completo").eq("github_estado", "sin_pedir").eq("es_prueba", false).not("github_usuario", "is", null).order("creado_en")
      : Promise.resolve({ data: null }),
  ]);
  return (
    <>
      {yo.rol === "admin" && <GithubPendientes filas={esperanGithub((alumnos.data ?? []) as FilaGithub[])} />}
      <Sistemas lista={(data ?? []) as FilaSistemaPanel[]} />
    </>
  );
}

export default function PaginaSistemas() {
  return (
    <>
      <PortadaD etiqueta="Panel" titulo="Sistemas" texto="Las guías de los 9 sistemas que replican los alumnos del completo." />
      <Suspense fallback={<p className="cargando">Cargando los sistemas…</p>}>
        <Contenido />
      </Suspense>
    </>
  );
}
