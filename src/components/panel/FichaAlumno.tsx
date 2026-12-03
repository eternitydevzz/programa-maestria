"use client";
// Ficha del alumno (maqueta panel-alumnos.html: aside.ficha glass con cara, dl y acciones). El revisor la ve sin acciones
// (solo lectura). Cambiar el plan aquí no toca Stripe: si tiene suscripción activa, avisa «Cancélala en Stripe».
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useState, useTransition } from "react";
import { pasarAlumnoAlEquipo } from "@/lib/acciones/equipo";
import { cambiarAlumno, corregirPrograma, enlaceAcceso, reenviarAcceso, revisarBorrado, type AccionFicha } from "@/lib/acciones/alumnos-panel";
import { nombrePrograma } from "@/lib/contratos/textos";
import type { Ficha } from "@/lib/datos/panel";
import { respuestasLegibles } from "@/lib/onboarding/preguntas";
import { fechaCorta, haceCuanto, Mini } from "./Alumnos";

const PLAN: Record<string, string> = { membresia: "Club", completo: "Programa completo" };
const OPCION: Record<string, string> = {
  club_mensual: "Club · $47/mes", club_anual: "Club · $470/año", completo_unico: "Completo · pago único",
  completo_2m: "Completo · 2 cuotas", completo_3m: "Completo · 3 cuotas", completo_4s: "Completo · 4 cuotas", completo_8s: "Completo · 8 cuotas",
};
const ESTADO_ENT: Record<string, [string, string]> = { enviado: ["Pendiente", "naranja"], a_corregir: ["A corregir", "gris"], aprobado: ["Aprobado", "verde"] };

export function FichaAlumno({ f, esAdmin, certificados }: { f: Ficha; esAdmin: boolean; certificados?: React.ReactNode }) {
  const a = f.alumno;
  const router = useRouter();
  const [aviso, setAviso] = useState("");
  const [abierta, setAbierta] = useState<"" | "plan" | "fin" | "alta" | "equipo">("");
  const [valor, setValor] = useState("");
  const [enlace, setEnlace] = useState("");
  const [haciendo, empezar] = useTransition();
  const tiene = a.tiene_acceso;

  const hacer = (accion: AccionFicha, valores: Record<string, unknown> = {}, confirmar?: string) => {
    if (confirmar && !window.confirm(confirmar)) return;
    empezar(async () => {
      const r = await cambiarAlumno(a.id, accion, valores);
      setAviso(r.ok ? (r.datos.aviso ?? "Guardado.") : r.error.mensaje);
      if (r.ok) { setAbierta(""); router.refresh(); }
    });
  };
  const borrado = (aprobar: boolean) => {
    if (aprobar && !window.confirm(`¿Borrar la cuenta de ${a.nombre} y todos sus datos? No se puede deshacer.`)) return;
    empezar(async () => {
      const r = await revisarBorrado(f.borrado!.id, aprobar);
      setAviso(r.ok ? (r.datos.aviso ?? "Petición rechazada.") : r.error.mensaje);
      if (r.ok) router.push(aprobar ? "/admin/alumnos" : `/admin/alumnos?id=${a.id}`);
      router.refresh();
    });
  };

  return (
    <aside className="ficha glass" aria-label={`Ficha de ${a.nombre}`}>
      <div className="cara">
        <Mini f={a} grande />
        <div><b>{a.nombre}</b><p>{a.email}{f.whatsapp ? ` · ${f.whatsapp}` : ""}</p></div>
      </div>
      {a.email_rebota && <p className="aviso-ficha">No se le envían emails (su email rebotó o los desactivaste). En la app le sale «Tu email no es válido» con el botón para cambiarlo.</p>}
      {esAdmin && a.rol === "alumno" && (
        <label className="campo">
          <span><input type="checkbox" checked={!a.email_rebota} disabled={haciendo} onChange={(e) => hacer("emails", { enviar: e.target.checked })} /> Enviarle emails</span>
        </label>
      )}
      <dl>
        <dt>Plan</dt><dd>{f.suscripcion ? OPCION[f.suscripcion.opcion] ?? PLAN[a.plan ?? ""] : a.plan ? PLAN[a.plan] : "—"}</dd>
        <dt>Alta</dt><dd>{fechaCorta(a.fecha_alta)}{a.semana ? ` · semana ${a.semana}` : ""}</dd>
        <dt>Fin de acceso</dt><dd>{a.acceso_gratis && !a.acceso_hasta ? "para siempre" : fechaCorta(a.acceso_hasta)}</dd>
        <dt>Avance</dt><dd>{a.avance ?? 0} %</dd>
        <dt>Puntos</dt><dd>{a.puntos}{a.nivel ? ` · ${a.nivel}` : ""}</dd>
        <dt>Último acceso</dt><dd suppressHydrationWarning>{haceCuanto(a.ultimo_acceso)}</dd>
        <dt>Maestro (30 días)</dt><dd>{f.maestro.total} preguntas · {f.maestro.conIa} con IA</dd>
        <dt>Simulador</dt><dd>{f.simulador.hoy} {f.simulador.hoy === 1 ? "llamada" : "llamadas"} hoy · {f.simulador.total} en total</dd>
        {f.suscripcion && (<><dt>Pago</dt><dd>{f.suscripcion.estado}{f.suscripcion.cuotas_total ? ` · ${f.suscripcion.cuotas_pagadas}/${f.suscripcion.cuotas_total} cuotas` : ""}</dd></>)}
        {f.stripeCustomer && (<><dt>Stripe</dt><dd><a href={`https://dashboard.stripe.com/customers/${encodeURIComponent(f.stripeCustomer)}`} target="_blank" rel="noopener noreferrer">Ver cliente →</a></dd></>)}
      </dl>

      <span className="mono">Avance por módulo</span>
      {!f.modulos.some((m) => m.hechas > 0) ? <p className="nota">Todavía no ha completado ninguna clase.</p> : (
        <>
          <div className="barras">
            {f.modulos.filter((m) => m.hechas > 0).map((m) => {
              const p = m.total ? Math.round((100 * m.hechas) / m.total) : 0;
              return <div key={m.codigo} className="barra-mod" title={m.titulo}><span className="mono">{m.codigo}</span><div className="barra"><div style={{ width: `${p}%` }} /></div><span>{p} %</span></div>;
            })}
          </div>
        </>
      )}
      {!!f.entregables.length && (
        <>
          <span className="mono">Entregables</span>
          <div className="lista-p">
            {f.entregables.map((e) => (
              <div key={e.id}><Link href={`/admin/entregables?estado=${e.estado}&id=${e.id}`}>{e.clase}</Link><span className={`tipo ${ESTADO_ENT[e.estado]?.[1] ?? ""}`}>{ESTADO_ENT[e.estado]?.[0] ?? e.estado}</span></div>
            ))}
          </div>
        </>
      )}

      {f.borrado && (
        <div className="borrado">
          <span className="mono">Pide que se borren sus datos</span>
          <p>{fechaCorta(f.borrado.pedido_en)}{f.borrado.motivo ? ` · «${f.borrado.motivo}»` : ""}</p>
          {esAdmin && (
            <div className="acciones">
              <button type="button" className="btn-sec rojo" disabled={haciendo} onClick={() => borrado(true)}>Borrar cuenta y datos</button>
              <button type="button" className="btn-sec" disabled={haciendo} onClick={() => borrado(false)}>Rechazar</button>
            </div>
          )}
        </div>
      )}

      {a.rol === "alumno" && (
        <>
          <span className="mono" id="contrato">Onboarding y contrato</span>
          {f.onboarding?.datos_en ? (
            <dl>
              <dt>Nombre completo</dt><dd>{f.onboarding.nombre_completo}</dd>
              <dt>Dónde</dt><dd>{[f.onboarding.direccion, f.onboarding.ciudad, f.onboarding.pais].filter(Boolean).join(", ") || "—"}</dd>
              <dt>Compra como</dt><dd>{f.onboarding.compra_como === "empresa" ? `Empresa · ${f.onboarding.empresa_nombre ?? ""}` : "Persona"}</dd>
              <dt>DNI o pasaporte</dt><dd>{f.onboarding.dni ?? "—"}</dd>
              {a.plan === "completo" && <><dt>Programa (lo eligió él)</dt><dd>{f.onboarding.programa === "vip" ? "VIP" : f.onboarding.programa === "grupal" ? "Grupal" : "—"}{f.onboarding.forma_pago ? ` · ${f.onboarding.forma_pago === "plazos" ? "a plazos" : "pago único"}` : ""}</dd></>}
              <dt>Contrato</dt><dd>{f.contrato
                ? <>Firmado el {new Date(f.contrato.firmado_en).toLocaleDateString("es-ES")} ({nombrePrograma(f.contrato.programa)}, {f.contrato.version}) · <a href={`/api/contratos/${f.contrato.id}/pdf`}>Descargar PDF</a></>
                : "Sin firmar"}</dd>
              {respuestasLegibles(f.onboarding.respuestas).map((r) => <Fragment key={r.pregunta}><dt>{r.pregunta}</dt><dd>{r.respuesta}</dd></Fragment>)}
            </dl>
          ) : <p className="ayuda">Todavía no ha rellenado sus datos de «Antes de empezar».</p>}
          {esAdmin && a.plan === "completo" && f.onboarding?.datos_en && (
            <div className="acciones">
              {(["grupal", "vip"] as const).filter((p) => p !== f.onboarding?.programa).map((p) => (
                <button key={p} type="button" className="btn-sec" disabled={haciendo} onClick={() => {
                  if (!window.confirm(`¿Corregir el programa de ${a.nombre} a ${p === "vip" ? "VIP" : "Grupal"}?${f.contrato ? " Tendrá que firmar el contrato correcto la próxima vez que entre." : ""}`)) return;
                  empezar(async () => { const r = await corregirPrograma(a.id, p); setAviso(r.ok ? (r.datos.aviso ?? "Corregido.") : r.error.mensaje); if (r.ok) router.refresh(); });
                }}>Corregir a {p === "vip" ? "VIP" : "Grupal"}</button>
              ))}
            </div>
          )}
        </>
      )}

      {esAdmin && a.rol === "alumno" && (
        <>
          <span className="mono">Acciones</span>
          <div className="acciones">
            {tiene
              ? <button type="button" className="btn-sec" disabled={haciendo} onClick={() => hacer("pausar", {}, `¿Pausar el acceso de ${a.nombre}?`)}>Pausar</button>
              : <button type="button" className="btn-sec" disabled={haciendo} onClick={() => hacer("reactivar")}>Reactivar</button>}
            <button type="button" className="btn-sec" disabled={haciendo} onClick={() => empezar(async () => { const r = await reenviarAcceso(a.id); setAviso(r.ok ? "Le llega el email para crear su contraseña." : r.error.mensaje); })}>Reenviar acceso</button>
            <button type="button" className="btn-sec" disabled={haciendo} onClick={() => empezar(async () => {
              const r = await enlaceAcceso(a.id);
              if (!r.ok) return setAviso(r.error.mensaje);
              setEnlace(r.datos.url);
              const copiado = await navigator.clipboard?.writeText(r.datos.url).then(() => true, () => false);
              setAviso(copiado ? "Enlace copiado. Pégaselo por WhatsApp: entra sin contraseña (un solo uso)." : "Copia el enlace de abajo y pégaselo por WhatsApp.");
            })}>Copiar enlace de acceso</button>
            <button type="button" className="btn-sec" onClick={() => { setAbierta("plan"); setValor(a.plan === "completo" ? "membresia" : "completo"); }}>Cambiar plan</button>
            <button type="button" className="btn-sec" onClick={() => { setAbierta("fin"); setValor(a.acceso_hasta?.slice(0, 10) ?? ""); }}>Cambiar fecha de fin</button>
            <button type="button" className="btn-sec" onClick={() => { setAbierta("alta"); setValor(a.fecha_alta.slice(0, 10)); }}>Cambiar fecha de alta</button>
            <button type="button" className="btn-sec" onClick={() => { setAbierta("equipo"); setValor("editor"); }}>Pasar al equipo</button>
            {a.estado !== "baja" && <button type="button" className="btn-sec rojo" disabled={haciendo} onClick={() => hacer("baja", {}, `¿Dar de baja a ${a.nombre}? Pierde el acceso; su progreso se guarda.`)}>Dar de baja</button>}
          </div>
          {abierta && (
            <form className="acciones campo" onSubmit={(e) => {
              e.preventDefault();
              if (abierta === "equipo") {
                if (!window.confirm(`¿Pasar a ${a.nombre} al equipo como ${valor}? Conserva su plan; si lo quitas del equipo, vuelve a ser alumno.`)) return;
                return empezar(async () => {
                  const r = await pasarAlumnoAlEquipo(a.id, valor);
                  setAviso(r.ok ? `${a.nombre} ya es del equipo (${valor}). Lo ves en Panel → Equipo.` : r.error.mensaje);
                  if (r.ok) { setAbierta(""); router.refresh(); }
                });
              }
              hacer(abierta, abierta === "plan" ? { plan: valor } : abierta === "fin" ? { hasta: valor || null } : { desde: valor }); }}>
              {abierta === "equipo" ? (
                <label className="campo">Rol en el equipo
                  <select value={valor} onChange={(e) => setValor(e.target.value)}><option value="editor">Editor · contenido</option><option value="revisor">Revisor · entregables</option><option value="admin">Admin · todo</option></select>
                </label>
              ) : abierta === "plan" ? (
                <label className="campo">Nuevo plan
                  <select value={valor} onChange={(e) => setValor(e.target.value)}><option value="membresia">Club Código Maestria</option><option value="completo">Programa completo</option></select>
                </label>
              ) : (
                <label className="campo">{abierta === "fin" ? "Fecha de fin (vacía = sin fin)" : "Fecha de alta (mueve su drip)"}
                  <input type="date" value={valor} onChange={(e) => setValor(e.target.value)} required={abierta === "alta"} />
                </label>
              )}
              <button type="submit" className="btn" disabled={haciendo}>Guardar</button>
              <button type="button" className="btn-sec" onClick={() => setAbierta("")}>Cancelar</button>
            </form>
          )}
          {enlace && (
            <label className="campo">Enlace de acceso
              <input type="text" readOnly value={enlace} onFocus={(e) => e.currentTarget.select()} />
            </label>
          )}
          {certificados}
          <p className="nota">Cambiar el plan aquí no toca Stripe: si tiene suscripción activa, te avisa «Cancélala en Stripe».</p>
        </>
      )}
      {aviso && <p className="panel-aviso" role="status">{aviso}</p>}
    </aside>
  );
}
