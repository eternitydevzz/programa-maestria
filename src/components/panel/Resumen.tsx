// Panel → Resumen (plan §8.1): el mismo HTML y las clases de maquetas/panel.html (rejilla negocio de cifras, dos-col con
// «¿Dónde se atascan?», últimos entregables y últimas solicitudes). Solo admin.
import Link from "next/link";
import type { Resumen as Datos } from "@/lib/datos/panel";
import { dolaresPanel } from "@/lib/panel/negocio";

type Props = {
  r: Datos;
  modulos: { codigo: string; titulo: string; avance: number; alumnos: number }[];
  entregables: { alumno: string; foto: string | null; clase: string; estado: string }[];
  solicitudes: { nombre: string; creado_en: string }[];
};

const n = (v: unknown) => Number(v ?? 0);
const formato = new Intl.NumberFormat("es-ES", { useGrouping: "always" });
const hace = (iso: string) => {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return d <= 0 ? "de hoy" : d === 1 ? "de ayer" : `de hace ${d} días`;
};
const COLORES = ["#0070f8", "#20c997", "#a46bff", "#ff9a3c", "#ff5fa2"];
const ESTADO: Record<string, [string, string]> = { enviado: ["Pendiente", "naranja"], a_corregir: ["A corregir", "gris"], aprobado: ["Aprobado", "verde"] };

function Cifra({ titulo, valor, nota, alerta }: { titulo: string; valor: string; nota: React.ReactNode; alerta?: boolean }) {
  return (
    <div className={`cifra glass${alerta ? " alerta" : ""}`}>
      <span className="mono">{titulo}</span>
      <b>{valor}</b>
      <small>{nota}</small>
    </div>
  );
}

export function Resumen({ r, modulos, entregables, solicitudes }: Props) {
  const conAcceso = n(r.con_acceso);
  const gratis = n(r.con_acceso_gratis);
  const maestroTotal = n(r.maestro_total);
  return (
    <>
      <section className="rejilla negocio">
        <Cifra titulo="MRR estimado" valor={dolaresPanel(r.mrr)} nota={`${r.clubPagando} del Club pagando (anual repartido en 12)`} />
        <Cifra titulo="Altas · bajas del mes" valor={`${n(r.altas_mes)} · ${n(r.bajas_mes)}`} nota={<>Tasa de bajas <span className="baja">{String(r.tasaBajas).replace(".", ",")} %</span></>} />
        <Cifra titulo="Cancelaciones programadas" valor={dolaresPanel(r.cancelanAlMes)} nota={`al mes dejarán de entrar (${r.cancelan} ${r.cancelan === 1 ? "alumno" : "alumnos"})`} />
        <Cifra titulo="Con acceso" valor={formato.format(conAcceso)} nota={`${conAcceso - gratis} de pago · ${gratis} gratis`} />
      </section>
      <section className="rejilla negocio">
        <Cifra titulo="Alumnos por plan" valor={`${n(r.club)} · ${n(r.completo)}`} nota="Club · Completo" />
        <Cifra titulo="Activos 7 / 30 días" valor={`${n(r.activos_7)} / ${n(r.activos_30)}`} nota={`% medio del programa: ${n(r.avance_medio)} %`} />
        <Cifra titulo="Pagos fallidos hoy" valor={String(n(r.pagos_fallidos))} nota="se cortan mañana si no pagan" alerta={n(r.pagos_fallidos) > 0} />
        <Cifra titulo="Completos que terminan en 30 días" valor={String(n(r.terminan_30))} nota="avisos a los 15 y 7 días" />
        <Cifra titulo="Solicitudes nuevas" valor={String(n(r.solicitudes))} nota={r.solicitud_vieja ? `la más vieja, ${hace(String(r.solicitud_vieja))}` : "ninguna pendiente"} />
        <Cifra titulo="Entregables pendientes" valor={String(n(r.entregables))} nota={`de ${n(r.entregables_alumnos)} ${n(r.entregables_alumnos) === 1 ? "alumno" : "alumnos"}`} />
        <Cifra titulo="Maestro sin IA" valor={maestroTotal ? `${Math.round((100 * n(r.maestro_sin_ia)) / maestroTotal)} %` : "—"} nota="objetivo: 90 % · últimos 30 días" />
        <Cifra titulo="Gasto de IA del mes" valor={`$${n(r.gasto_ia_mes).toFixed(2).replace(".", ",")}`} nota="Maestro, Generar, Simulador y pre-revisión" />
      </section>
      {n(r.borrados) > 0 && (
        <p className="aviso-borrados glass">
          {n(r.borrados)} {n(r.borrados) === 1 ? "alumno ha pedido" : "alumnos han pedido"} que se borren sus datos. <Link href="/admin/alumnos?filtro=todos">Revísalo en su ficha →</Link>
        </p>
      )}

      <div className="dos-col resumen-col">
        <section className="t glass">
          <span className="mono">Avance por módulo</span>
          <h3>¿Dónde se atascan?</h3>
          {modulos.length ? (
            <div className="barras">
              {modulos.map((m) => (
                <div key={m.codigo} className="barra-mod" title={`${m.titulo} · ${m.alumnos} ${m.alumnos === 1 ? "alumno" : "alumnos"}`}>
                  <span className="mono">{m.codigo}</span>
                  <div className="barra"><div style={{ width: `${m.avance}%` }} /></div>
                  <span>{m.avance} %</span>
                </div>
              ))}
            </div>
          ) : <p>Todavía no hay alumnos con módulos abiertos.</p>}
        </section>
        <div className="columna">
          <section className="t glass">
            <span className="mono">Últimos entregables</span>
            {entregables.length ? (
              <div className="lista-p">
                {entregables.map((e, i) => (
                  <div key={i}>
                    <span className={`mini${e.foto ? " con-foto" : ""}`} style={{ background: COLORES[i % COLORES.length] }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {e.foto ? <img src={e.foto} alt="" loading="lazy" /> : e.alumno.charAt(0).toUpperCase()}
                    </span>
                    {e.alumno.split(" ")[0]} · {e.clase}
                    <span className={`tipo ${ESTADO[e.estado]?.[1] ?? ""}`}>{ESTADO[e.estado]?.[0] ?? e.estado}</span>
                  </div>
                ))}
              </div>
            ) : <p>Todavía no hay entregables.</p>}
            <Link href="/admin/entregables" className="enlace-mas">Ver la bandeja →</Link>
          </section>
          <section className="t glass">
            <span className="mono">Últimas solicitudes</span>
            {solicitudes.length ? (
              <div className="lista-p">
                {solicitudes.map((s, i) => (
                  <div key={i}>
                    <span className="mini" style={{ background: COLORES[(i + 3) % COLORES.length] }}>{s.nombre.charAt(0).toUpperCase()}</span>
                    {s.nombre}
                    <span className="tipo">Nueva</span>
                  </div>
                ))}
              </div>
            ) : <p>No hay solicitudes pendientes.</p>}
            <Link href="/admin/solicitudes" className="enlace-mas">{n(r.solicitudes) === 0 ? "Ver solicitudes" : n(r.solicitudes) === 1 ? "Ver la solicitud" : `Ver las ${n(r.solicitudes)} solicitudes`} →</Link>
          </section>
        </div>
      </div>
    </>
  );
}
