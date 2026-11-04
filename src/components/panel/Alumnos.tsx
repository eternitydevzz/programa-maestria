"use client";
// Panel → Alumnos (plan §8.3): el mismo HTML y las clases de maquetas/panel-alumnos.html (barra-acc con buscador, chips con
// contador y CSV; dos-col con la tabla y la ficha). El filtro y la búsqueda van en el navegador; la ficha, con ?id=.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { Chip, Chips } from "@/components/ui/Chips";
import { contar, etiquetaEstado, filtrar, FILTROS, type FilaAlumno, type Filtro } from "@/lib/panel/filtros";

const COLORES = ["#a46bff", "#0070f8", "#20c997", "#ff5fa2", "#ff9a3c", "#0057d8"];
const color = (id: string) => COLORES[parseInt(id.replace(/-/g, "").slice(-2), 16) % COLORES.length];
const PLAN: Record<string, string> = { membresia: "Club", completo: "Completo" };
const ORIGEN: Record<string, string> = { stripe: "Stripe", solicitud: "Solicitud", manual: "Alta a mano", gratis: "Acceso gratis" };
const formato = new Intl.NumberFormat("es-ES", { useGrouping: "always" });

export const fechaCorta = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", timeZone: "America/New_York" }) : "—");
export function haceCuanto(iso: string | null): string {
  if (!iso) return "nunca";
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return d <= 0 ? "hoy" : d === 1 ? "ayer" : `hace ${d} días`;
}
// Con foto, la foto (Cristian, 4 nov); sin foto, la inicial de color
export function Mini({ f, grande }: { f: Pick<FilaAlumno, "id" | "nombre"> & { foto?: string | null }; grande?: boolean }) {
  return (
    <span className={`mini${grande ? " grande" : ""}${f.foto ? " con-foto" : ""}`} style={{ background: color(f.id) }} aria-hidden="true">
      {/* URL firmada de 1 hora del bucket privado (como el Ranking) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {f.foto ? <img src={f.foto} alt="" loading="lazy" /> : f.nombre.trim().charAt(0).toUpperCase()}
    </span>
  );
}

type Props = { filas: FilaAlumno[]; filtro: Filtro; abierto: string | null; ficha: ReactNode; esAdmin: boolean; acciones: ReactNode };

export function Alumnos({ filas, filtro: inicial, abierto, ficha, esAdmin, acciones }: Props) {
  const router = useRouter();
  const [filtro, setFiltro] = useState<Filtro>(inicial);
  const [busca, setBusca] = useState("");
  const cuenta = contar(filas);
  const vista = filtrar(filas, filtro, busca);
  const ir = (id: string) => router.push(`/admin/alumnos?filtro=${filtro}&id=${id}`, { scroll: false });

  return (
    <>
      {acciones}
      <div className="barra-acc">
        <label className="buscar">
          <Icon nombre="buscar" />
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar alumno" aria-label="Buscar alumno por nombre o email" />
        </label>
        <Chips etiqueta="Filtrar alumnos">
          {FILTROS.map((x) => <Chip key={x.clave} activo={filtro === x.clave} contador={cuenta[x.clave]} onClick={() => setFiltro(x.clave)}>{x.texto}</Chip>)}
        </Chips>
        {/* Exportar (§8.9): son descargas (Route Handler), no páginas */}
        {esAdmin && (
          <span className="csv csv-grupo" aria-label="Exportar en CSV">
            <a className="btn-sec" href="/api/export/alumnos" download>CSV alumnos</a>
            <a className="btn-sec" href="/api/export/progreso" download>CSV progreso</a>
            <a className="btn-sec" href="/api/export/entregables" download>CSV entregables</a>
          </span>
        )}
      </div>
      <div className="dos-col ficha-col">
        {vista.length ? (
          <div className="envoltura-tabla glass">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Alumno</th><th>Plan</th><th className="oc">Origen</th><th className="oc">Semana</th><th className="oc">%</th><th className="oc">Último acceso</th>
                  <th className="oc">Puntos</th><th className="oc">Nivel</th><th>Estado</th><th className="oc">Fin de acceso</th>
                </tr>
              </thead>
              <tbody>
                {vista.map((f) => {
                  const e = etiquetaEstado(f);
                  return (
                    <tr key={f.id} className={f.id === abierto ? "abierta" : undefined} onClick={() => ir(f.id)}>
                      <td>
                        <Link href={`/admin/alumnos?filtro=${filtro}&id=${f.id}`} scroll={false} className="nombre-av" onClick={(ev) => ev.stopPropagation()}>
                          <Mini f={f} />{f.nombre}
                        </Link>
                      </td>
                      <td>{f.plan ? PLAN[f.plan] : "—"}</td>
                      <td className="oc">{ORIGEN[f.origen] ?? f.origen}</td>
                      <td className="oc num">{f.semana ?? "—"}</td>
                      <td className="oc num">{f.avance === null ? "—" : `${f.avance} %`}</td>
                      <td className="oc" suppressHydrationWarning>{haceCuanto(f.ultimo_acceso)}</td>
                      <td className="oc num">{formato.format(f.puntos)}</td>
                      <td className="oc">{f.nivel ?? "—"}</td>
                      <td><span className={`tipo ${e.color}`}>{e.texto}</span>{f.email_rebota && <span className="tipo rojo" title="No se le envían emails: su email rebotó o se desactivaron">Sin emails</span>}{f.borrado_pedido && <span className="tipo rojo" title="Ha pedido que se borren sus datos">Borrar</span>}</td>
                      <td className="oc">{f.acceso_gratis && !f.acceso_hasta ? "para siempre" : fechaCorta(f.acceso_hasta)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="panel-vacio">{busca ? "Nadie coincide con la búsqueda." : "No hay nadie en este filtro."}</p>
        )}
        {ficha ?? <aside className="ficha glass"><span className="mono">Ficha</span><p>Abre un alumno para ver su avance, sus entregables y sus pagos.</p></aside>}
      </div>
    </>
  );
}
