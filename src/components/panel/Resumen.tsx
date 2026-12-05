// Panel → Resumen. Rebranding (Cristian, 5 dic): la estructura de maquetas/panel-resumen-v2.html con el estilo nuevo.
// Portada «Hola» con MRR y acceso; «Hoy» con lo que espera, por urgencia (lo que está a cero no sale); cuántos siguen
// activos; Club o Completo; dónde se atascan (con la mayor caída entre módulos seguidos) y 4 cifras. Solo admin.
import Link from "next/link";
import type { ReactNode } from "react";
import type { Resumen as Datos } from "@/lib/datos/panel";
import { dolaresPanel } from "@/lib/panel/negocio";

type Props = {
  nombre: string;
  r: Datos;
  modulos: { codigo: string; titulo: string; avance: number; alumnos: number }[];
  canjesPendientes: number;
};

const n = (v: unknown) => Number(v ?? 0);
const formato = new Intl.NumberFormat("es-ES", { useGrouping: "always" });
const hace = (iso: string) => {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return d <= 0 ? "de hoy" : d === 1 ? "de ayer" : `de hace ${d} días`;
};
const pct = (parte: number, total: number) => (total ? Math.round((100 * parte) / total) : 0);

// La mayor caída de avance entre dos módulos seguidos (solo si baja)
export function mayorCaida(modulos: { codigo: string; avance: number }[]): { de: string; a: string; puntos: number } | null {
  let mejor: { de: string; a: string; puntos: number } | null = null;
  for (let i = 1; i < modulos.length; i++) {
    const baja = modulos[i - 1].avance - modulos[i].avance;
    if (baja > 0 && (!mejor || baja > mejor.puntos)) mejor = { de: modulos[i - 1].codigo, a: modulos[i].codigo, puntos: baja };
  }
  return mejor;
}

type Tarea = { n: number; titulo: string; nota: string; href: string; ir: string; tono: "urg" | "azul" | "oro" };

export function Resumen({ nombre, r, modulos, canjesPendientes }: Props) {
  const conAcceso = n(r.con_acceso);
  const gratis = n(r.con_acceso_gratis);
  const maestroTotal = n(r.maestro_total);
  const club = n(r.club), completo = n(r.completo);
  const hoy: Tarea[] = ([
    { n: n(r.pagos_fallidos), titulo: n(r.pagos_fallidos) === 1 ? "Pago fallido" : "Pagos fallidos", nota: "Se cortan mañana si no pagan", href: "/admin/alumnos?filtro=pago_fallido", ir: "Ver quién es", tono: "urg" },
    { n: n(r.solicitudes), titulo: n(r.solicitudes) === 1 ? "Solicitud nueva" : "Solicitudes nuevas", nota: r.solicitud_vieja ? `La más vieja, ${hace(String(r.solicitud_vieja))}` : "", href: "/admin/solicitudes", ir: "Revisar", tono: "azul" },
    { n: n(r.entregables), titulo: n(r.entregables) === 1 ? "Entregable" : "Entregables", nota: `De ${n(r.entregables_alumnos)} ${n(r.entregables_alumnos) === 1 ? "alumno" : "alumnos"}`, href: "/admin/entregables", ir: "Abrir la bandeja", tono: "azul" },
    { n: canjesPendientes, titulo: canjesPendientes === 1 ? "Canje de puntos" : "Canjes de puntos", nota: "Esperan tu aprobación", href: "/admin/canjes", ir: "Ver los canjes", tono: "oro" },
  ] satisfies Tarea[]).filter((t) => t.n > 0);
  const total = hoy.reduce((s, t) => s + t.n, 0);
  const caida = mayorCaida(modulos);
  const fecha = new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "short", timeZone: "Europe/Madrid" });
  const frase = !total ? "Todo al día: no tienes nada esperándote."
    : `Tienes ${total} ${total === 1 ? "cosa esperándote" : "cosas esperándote"}. La más urgente: ${hoy[0].titulo.toLowerCase()}.`;
  const embudo: [string, number][] = [["Con acceso", conAcceso], ["Activos 30 días", n(r.activos_30)], ["Activos 7 días", n(r.activos_7)]];

  return (
    <>
      <section className="pd-lienzo portada-d pd-entra con-derecha rs-portada">
        <div className="pd-aurora" aria-hidden="true"><i /><i /><i /></div><div className="pd-rejilla" aria-hidden="true" />
        <div className="pdd-texto">
          <span className="pd-etiqueta">Panel · {fecha}</span>
          <h1 className="pd-titular">Hola, {nombre.split(" ")[0]}</h1>
          <p className="pd-sub">{frase}</p>
        </div>
        <div className="pdd-derecha rs-cifras">
          <div><span>MRR estimado</span><b>{dolaresPanel(r.mrr)}</b><small>{r.clubPagando} del Club pagando</small></div>
          <div><span>Con acceso</span><b>{formato.format(conAcceso)}</b><small>{conAcceso - gratis} de pago · {gratis} gratis</small></div>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- es una descarga (Route Handler), no una página */}
          <a className="btn-sec rs-csv" href="/api/export/alumnos">Exportar CSV</a>
        </div>
      </section>

      <section className="rs-seccion">
        <h2>Hoy</h2>
        <p className="rs-sub">Ordenado por urgencia. Lo que está a cero no sale aquí.</p>
        {hoy.length ? (
          <div className="rs-hoy">
            {hoy.map((t) => (
              <Link key={t.href} href={t.href} className={`rs-t ${t.tono}`}>
                <span className="n">{t.n}</span><b>{t.titulo}</b>{t.nota && <small>{t.nota}</small>}<span className="ir">{t.ir} →</span>
              </Link>
            ))}
          </div>
        ) : <p className="rs-vacio">✓ Todo al día.</p>}
        <div className="rs-aldia">
          {n(r.borrados) > 0
            ? <Link href="/admin/alumnos?filtro=todos" className="rs-pildora alerta">{n(r.borrados)} {n(r.borrados) === 1 ? "petición" : "peticiones"} de borrado · revisar en su ficha →</Link>
            : <span className="rs-pildora">Peticiones de borrado: 0</span>}
        </div>
      </section>

      <section className="rs-seccion rs-par">
        <Caja titulo="¿Cuántos siguen activos?" texto="De los alumnos con acceso, cuántos entraron hace poco.">
          <div className="rs-embudo">
            {embudo.map(([etq, v]) => (
              <div key={etq} className="rs-paso"><span>{etq}</span><i style={{ width: `${Math.max(pct(v, conAcceso), v ? 6 : 0)}%` }} data-pct={`${pct(v, conAcceso)} %`} /><b>{formato.format(v)}</b></div>
            ))}
          </div>
          <p className="rs-nota">Avance medio del programa: {n(r.avance_medio)} %</p>
        </Caja>
        <Caja titulo="Club o Completo" texto="Alumnos con acceso.">
          {club + completo > 0 ? (
            <div className="rs-split" role="img" aria-label={`${club} del Club y ${completo} del Completo`}>
              {club > 0 && <div className="club" style={{ flex: club }}>Club {club}</div>}
              {completo > 0 && <div className="comp" style={{ flex: completo }}>Completo {completo}</div>}
            </div>
          ) : <p className="rs-vacio">Todavía no hay alumnos con acceso.</p>}
          <div className="rs-mini">
            <div><span>Altas · bajas del mes</span><b>{n(r.altas_mes)} · {n(r.bajas_mes)}</b></div>
            <div><span>Completos que terminan en 30 días</span><b>{n(r.terminan_30)}</b></div>
          </div>
        </Caja>
      </section>

      <section className="rs-seccion rs-caja">
        <h3>¿Dónde se atascan?</h3>
        <p>Avance medio de cada módulo.</p>
        {caida && <p className="rs-aviso"><i aria-hidden="true" />La mayor caída: de {caida.de} a {caida.a}, {caida.puntos} puntos menos.</p>}
        {modulos.length ? (
          <div className="rs-eq" role="list">
            {modulos.map((m) => (
              <div key={m.codigo} role="listitem" className={`rs-col${caida?.a === m.codigo ? " caida" : ""}`} title={`${m.titulo} · ${m.alumnos} ${m.alumnos === 1 ? "alumno" : "alumnos"}`}
                aria-label={`${m.codigo}: ${m.avance} %`}>
                <em>{m.avance} %</em><i style={{ height: `${Math.max(m.avance, 2)}%` }} /><small>{m.codigo}</small>
              </div>
            ))}
          </div>
        ) : <p className="rs-vacio">Todavía no hay alumnos con módulos abiertos.</p>}
      </section>

      <section className="rs-cuatro">
        <div><span>Cancelaciones programadas</span><b>{dolaresPanel(r.cancelanAlMes)}</b><small>al mes · {r.cancelan} {r.cancelan === 1 ? "alumno" : "alumnos"}</small></div>
        <div><span>Tasa de bajas</span><b>{String(r.tasaBajas).replace(".", ",")} %</b><small>este mes</small></div>
        <div><span>Maestro sin IA</span><b>{maestroTotal ? `${pct(n(r.maestro_sin_ia), maestroTotal)} %` : "—"}</b><small>objetivo 90 % · últimos 30 días</small></div>
        <div><span>Gasto de IA del mes</span><b>${n(r.gasto_ia_mes).toFixed(2).replace(".", ",")}</b><small>Maestro, Generar, Simulador y pre-revisión</small></div>
      </section>
    </>
  );
}

function Caja({ titulo, texto, children }: { titulo: string; texto: string; children: ReactNode }) {
  return <div className="rs-caja"><h3>{titulo}</h3><p>{texto}</p>{children}</div>;
}
