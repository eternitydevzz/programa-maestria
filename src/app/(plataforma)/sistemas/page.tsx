import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/Icon";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { accesoSeccion } from "@/lib/datos/secciones";
import { exigirSesion } from "@/lib/dal";
import { INTRO_SISTEMAS, leerProximamente, leerSistemas } from "@/lib/datos";
import { clienteServidor } from "@/lib/supabase/servidor";
import { GithubUsuario } from "@/components/sistemas/GithubUsuario";

export const metadata: Metadata = { title: "Sistemas" };

// Copiado de maquetas/sistemas.html: título, «Acceso a los repos» y una tarjeta por sistema; los que están en borrador,
// como «Próximamente» (sin enlace)
async function Listado() {
  const yo = await exigirSesion("/sistemas");
  if ((await accesoSeccion(yo, "sistemas")) === "candado") return <SoloCompleto {...CANDADOS.sistemas} />;
  const supabase = await clienteServidor();
  const [{ sistemas }, proximamente, { data: gh }] = await Promise.all([
    leerSistemas(),
    leerProximamente(),
    supabase.from("perfiles").select("github_usuario, github_estado").eq("id", yo.id).maybeSingle(),
  ]);
  return (
    <>
      {yo.rol === "alumno" && <GithubUsuario usuario={(gh?.github_usuario as string | null) ?? null} estado={(gh?.github_estado as string) ?? "sin_pedir"} />}
      <div className="rejilla">
        {sistemas.map((s) => (
          <Link key={s.slug} href={`/sistemas/${s.slug}`} className="sist glass tarjeta">
            <div className="arriba">
              <span className={`tipo${s.nivel === "Avanzado" ? " naranja" : ""}`}>{s.nivel}</span>
              <span className="tipo gris">{s.plataforma}</span>
            </div>
            <h3>{s.nombre}</h3>
            <p>{s.descripcion}</p>
            <div className="stack">{s.stack.map((t) => <span key={t}>{t}</span>)}</div>
            <div className="pie"><span><Icon nombre="reloj" /> {s.tiempo}</span><b>Ver la guía →</b></div>
          </Link>
        ))}
        {proximamente.map((s) => (
          <div key={s.slug} className="sist glass tarjeta">
            <div className="arriba"><span className="tipo gris">Próximamente</span></div>
            <h3>{s.titulo}</h3>
            <p>Guía pendiente de escribir.</p>
            <div className="pie"><span>—</span></div>
          </div>
        ))}
      </div>
    </>
  );
}

export default function Sistemas() {
  const intro = INTRO_SISTEMAS;
  return (
    <>
      <div className="titulo-sec primero">
        <div>
          <span className="mono">{intro[0]}</span>
          <h2>{intro[1]}</h2>
          <p className="sub-sis">{intro[2]}</p>
        </div>
      </div>
      <Suspense fallback={<p className="cargando">Cargando sistemas…</p>}>
        <Listado />
      </Suspense>
    </>
  );
}
