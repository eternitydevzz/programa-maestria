import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type CSSProperties } from "react";
import { Icon, type NombreIcono } from "@/components/Icon";
import { CANDADO_SISTEMAS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { esClub, exigirSesion } from "@/lib/dal";
import { leerSistemas } from "@/lib/datos";
import { clienteServidor } from "@/lib/supabase/servidor";
import { GithubUsuario } from "@/components/sistemas/GithubUsuario";
import { colorSistema } from "@/lib/tipos";

export const metadata: Metadata = { title: "Sistemas" };

const ICONOS: Record<string, NombreIcono> = {
  "dashboard-ventas": "trofeo",
  "jarvis-os": "maestro",
  "web-creator-360": "capas",
  "autoguiones-pro": "video",
  "crea-tu-agencia": "sistemas",
  "carrusel-creator-pro": "copiar",
  "crear-videos": "play",
};

async function Listado() {
  const yo = await exigirSesion("/sistemas");
  if (esClub(yo)) return <SoloCompleto {...CANDADO_SISTEMAS} />;
  const supabase = await clienteServidor();
  const [{ intro, sistemas }, { data: gh }] = await Promise.all([
    leerSistemas(),
    supabase.from("perfiles").select("github_usuario, github_estado").eq("id", yo.id).maybeSingle(),
  ]);
  return (
    <>
      <section className="sis-cab glass aparece">
        <span className="mono">{intro[0]}</span>
        <h2>{intro[1]}</h2>
        <p>{intro[2]}</p>
      </section>
      {yo.rol === "alumno" && <GithubUsuario usuario={(gh?.github_usuario as string | null) ?? null} estado={(gh?.github_estado as string) ?? "sin_pedir"} />}
      <div className="sis-grid">
        {sistemas.map((s, i) => (
          <Link
            key={s.slug}
            href={`/sistemas/${s.slug}`}
            className="sis glass aparece"
            style={{ "--c": colorSistema(i), animationDelay: `${i * 50}ms` } as CSSProperties}
          >
            <div className={`sis-visual${s.portada ? " con-portada" : ""}`}>
              {/* La portada ya lleva el nombre escrito: el texto queda solo para lectores de pantalla */}
              {s.portada && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.portada} alt="" loading={i < 4 ? "eager" : "lazy"} />
              )}
              <div className="arriba">
                {!s.portada && (
                  <span className="icono">
                    <Icon nombre={ICONOS[s.slug] ?? "sistemas"} />
                  </span>
                )}
                <span className="nivel">{s.nivel}</span>
              </div>
              <strong className={s.portada ? "solo-lector" : undefined}>{s.nombre}</strong>
            </div>
            <div className="sis-txt">
              <span className="mono">{s.plataforma}</span>
              <p>{s.descripcion}</p>
              <div className="stack">
                {s.stack.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
              <div className="sis-pie">
                <span className="tiempo">
                  <Icon nombre="reloj" /> {s.tiempo}
                </span>
                <span className="btn">
                  Ver guía <Icon nombre="derecha" />
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}

export default function Sistemas() {
  return (
    <Suspense fallback={<p className="cargando">Cargando sistemas…</p>}>
      <Listado />
    </Suspense>
  );
}
