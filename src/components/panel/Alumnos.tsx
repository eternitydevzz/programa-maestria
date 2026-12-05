"use client";
// Panel → Alumnos (plan §8.3). Rebranding (Cristian, 5 dic: «Alumnos no es intuitivo»): la estructura de
// maquetas/panel-alumnos-v2.html. Cifras rápidas y altas arriba; buscador ancho y un solo «Exportar CSV»; chips; tabla con
// lo justo (email bajo el nombre, anillo de avance y punto de actividad) y la ficha en un panel lateral con pestañas.
// El filtro y la búsqueda van en el navegador; la ficha, con ?id=.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { Chip, Chips } from "@/components/ui/Chips";
import { contar, etiquetaEstado, filtrar, FILTROS, type FilaAlumno, type Filtro } from "@/lib/panel/filtros";

const COLORES = ["#a46bff", "#0070f8", "#20c997", "#ff5fa2", "#ff9a3c", "#0057d8"];
const color = (id: string) => COLORES[parseInt(id.replace(/-/g, "").slice(-2), 16) % COLORES.length];
const PLAN: Record<string, string> = { membresia: "Club", completo: "Completo" };
export const ORIGEN: Record<string, string> = { stripe: "Stripe", solicitud: "Solicitud", manual: "Alta a mano", gratis: "Acceso gratis" };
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

const DIA = 86_400_000;
// Punto de actividad: verde si entró en las últimas 24 h, ámbar si en la última semana, gris si no
const actividad = (iso: string | null) => {
  if (!iso) return "d-nunca";
  const d = Date.now() - new Date(iso).getTime();
  return d < DIA ? "d-hoy" : d < 7 * DIA ? "d-semana" : "d-nunca";
};

export function Alumnos({ filas, filtro: inicial, abierto, ficha, esAdmin, acciones }: Props) {
  const router = useRouter();
  const [filtro, setFiltro] = useState<Filtro>(inicial);
  const [busca, setBusca] = useState("");
  const cuenta = contar(filas);
  const vista = filtrar(filas, filtro, busca);
  const ir = (id: string) => router.push(`/admin/alumnos?filtro=${filtro}&id=${id}`, { scroll: false });
  const activosSemana = filas.filter((f) => f.rol === "alumno" && actividad(f.ultimo_acceso) !== "d-nunca").length;

  return (
    <>
      <div className="al-arriba">
        <div className="al-resumen" suppressHydrationWarning>
          <span>{cuenta.todos} {cuenta.todos === 1 ? "alumno" : "alumnos"}</span>
          <span className="d-hoy"><i />{activosSemana} {activosSemana === 1 ? "activo" : "activos"} esta semana</span>
          {cuenta.pago_fallido > 0 && <button type="button" className="d-mal" onClick={() => setFiltro("pago_fallido")}><i />{cuenta.pago_fallido} {cuenta.pago_fallido === 1 ? "pago fallido" : "pagos fallidos"}</button>}
        </div>
        {acciones}
      </div>
      <div className="al-barra">
        <label className="buscar">
          <Icon nombre="buscar" />
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nombre o email" aria-label="Buscar alumno por nombre o email" />
        </label>
        {/* Exportar (§8.9): son descargas (Route Handler), no páginas */}
        {esAdmin && (
          <details className="al-exportar">
            <summary className="btn-sec"><Icon nombre="descarga" /> Exportar CSV</summary>
            <div className="al-menu">
              <a href="/api/export/alumnos" download>Alumnos</a>
              <a href="/api/export/progreso" download>Progreso</a>
              <a href="/api/export/entregables" download>Entregables</a>
            </div>
          </details>
        )}
      </div>
      <Chips etiqueta="Filtrar alumnos">
        {FILTROS.map((x) => <Chip key={x.clave} activo={filtro === x.clave} contador={cuenta[x.clave]} onClick={() => setFiltro(x.clave)}>{x.texto}</Chip>)}
      </Chips>
      {vista.length ? (
        <div className="envoltura-tabla al-envoltura">
          <table className="tabla al-tabla">
            <thead>
              <tr><th>Alumno</th><th>Plan</th><th>Estado</th><th className="oc">Nivel</th><th className="oc">Último acceso</th><th className="oc num">Puntos</th></tr>
            </thead>
            <tbody>
              {vista.map((f) => {
                const e = etiquetaEstado(f);
                return (
                  <tr key={f.id} className={f.id === abierto ? "abierta" : undefined} onClick={() => ir(f.id)}>
                    <td>
                      <Link href={`/admin/alumnos?filtro=${filtro}&id=${f.id}`} scroll={false} className="al-quien" onClick={(ev) => ev.stopPropagation()}>
                        <span className={`al-anillo ${actividad(f.ultimo_acceso)}`} style={{ "--p": f.avance ?? 0 } as React.CSSProperties} title={f.avance === null ? undefined : `Avance ${f.avance} %`} suppressHydrationWarning>
                          <Mini f={f} /><i className="pt" />
                        </span>
                        <span className="al-nombre"><b>{f.nombre}</b><small>{f.email}</small></span>
                      </Link>
                    </td>
                    <td>{f.plan ? PLAN[f.plan] : "—"}</td>
                    <td><span className={`tipo ${e.color}`}>{e.texto}</span>{f.email_rebota && <span className="tipo rojo" title="No se le envían emails: su email rebotó o se desactivaron">Sin emails</span>}{f.borrado_pedido && <span className="tipo rojo" title="Ha pedido que se borren sus datos">Borrar</span>}</td>
                    <td className="oc">{f.nivel ? <span className="al-nivel">{f.nivel}</span> : "—"}</td>
                    <td className="oc" suppressHydrationWarning>{haceCuanto(f.ultimo_acceso)}</td>
                    <td className="oc num">{formato.format(f.puntos)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="panel-vacio">{busca ? "Nadie coincide con la búsqueda." : "No hay nadie en este filtro."}</p>
      )}
      {ficha}
    </>
  );
}
