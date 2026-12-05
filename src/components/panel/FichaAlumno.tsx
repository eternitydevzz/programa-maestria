"use client";
// Ficha del alumno. Rebranding (Cristian, 5 dic; maqueta panel-alumnos-v2.html): panel lateral encima de la lista con la
// cara y 3 cifras arriba y 4 pestañas (Resumen, Avance, Contrato, Acciones); lo mismo que antes, ordenado. El revisor la ve
// sin la pestaña Acciones (solo lectura). Cambiar el plan aquí no toca Stripe: si tiene suscripción activa, avisa.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState, useTransition } from "react";
import { pasarAlumnoAlEquipo } from "@/lib/acciones/equipo";
import { cambiarAlumno, corregirPrograma, enlaceAcceso, reenviarAcceso, revisarBorrado, type AccionFicha } from "@/lib/acciones/alumnos-panel";
import { nombrePrograma } from "@/lib/contratos/textos";
import type { Ficha } from "@/lib/datos/panel";
import { respuestasLegibles } from "@/lib/onboarding/preguntas";
import { fechaCorta, haceCuanto, Mini, ORIGEN } from "./Alumnos";
import { etiquetaEstado } from "@/lib/panel/filtros";

const PLAN: Record<string, string> = { membresia: "Club", completo: "Programa completo" };
const OPCION: Record<string, string> = {
  club_mensual: "Club · $47/mes", club_anual: "Club · $470/año", completo_unico: "Completo · pago único",
  completo_2m: "Completo · 2 cuotas", completo_3m: "Completo · 3 cuotas", completo_4s: "Completo · 4 cuotas", completo_8s: "Completo · 8 cuotas",
};
const ESTADO_ENT: Record<string, [string, string]> = { enviado: ["Pendiente", "naranja"], a_corregir: ["A corregir", "gris"], aprobado: ["Aprobado", "verde"] };

type Pestana = "resumen" | "avance" | "contrato" | "acciones";
const ROLES = [
  ["editor", "Editor", "Contenido: clases, tests, respuestas de Maestro y Sistemas"],
  ["revisor", "Revisor", "Entregables, tareas y Bolsa; ve alumnos sin poder cambiarlos"],
  ["admin", "Admin", "Todo el Panel"],
] as const;

export function FichaAlumno({ f, esAdmin, certificados, cerrar }: { f: Ficha; esAdmin: boolean; certificados?: React.ReactNode; cerrar: string }) {
  const a = f.alumno;
  const router = useRouter();
  const [pestana, setPestana] = useState<Pestana>("resumen");
  const boton = useRef<HTMLButtonElement>(null);
  const salir = () => router.push(cerrar, { scroll: false });
  // Al abrirse, el foco va a «Cerrar»; Escape la cierra
  useEffect(() => {
    boton.current?.focus();
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") router.push(cerrar, { scroll: false }); };
    addEventListener("keydown", tecla);
    return () => removeEventListener("keydown", tecla);
  }, [cerrar, router]);
  const conAcciones = esAdmin && a.rol === "alumno";
  const pestanas: [Pestana, string][] = [["resumen", "Resumen"], ["avance", "Avance"], ...(a.rol === "alumno" ? [["contrato", "Contrato"] as [Pestana, string]] : []), ...(conAcciones ? [["acciones", "Acciones"] as [Pestana, string]] : [])];
  const est = etiquetaEstado(a);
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

  const ver = (x: Pestana) => pestana !== x;   // para hidden={ver("…")}

  return (
    <>
      <div className="al-velo" onClick={salir} aria-hidden="true" />
      <aside className="al-ficha" role="dialog" aria-modal="true" aria-label={`Ficha de ${a.nombre}`}>
        <header className="al-cara">
          <div className="fila1">
            <Mini f={a} grande />
            <div><b>{a.nombre}</b><p>{a.email}{f.whatsapp ? ` · ${f.whatsapp}` : ""}</p></div>
            <button ref={boton} type="button" className="al-cerrar" onClick={salir} aria-label="Cerrar la ficha"><span aria-hidden="true">×</span></button>
          </div>
          <div className="tres">
            <div><span>Avance</span><b>{a.avance ?? 0} %</b></div>
            <div><span>Puntos</span><b>{a.puntos}</b><small>{a.nivel ?? ""}</small></div>
            <div><span>Estado</span><b><span className={`tipo ${est.color}`}>{est.texto}</span></b></div>
          </div>
        </header>
        <nav className="al-pest" role="tablist" aria-label="Partes de la ficha">
          {pestanas.map(([id, etq]) => (
            <button key={id} type="button" role="tab" id={`fp-${id}`} aria-controls={`fpp-${id}`} aria-selected={pestana === id} onClick={() => setPestana(id)}>{etq}</button>
          ))}
        </nav>
        <div className="al-cuerpo">
          {aviso && <p className="panel-aviso" role="status">{aviso}</p>}

          <section role="tabpanel" id="fpp-resumen" aria-labelledby="fp-resumen" hidden={ver("resumen")}>
            {a.email_rebota && <p className="aviso-ficha">No se le envían emails (su email rebotó o los desactivaste). En la app le sale «Tu email no es válido» con el botón para cambiarlo.</p>}
            {esAdmin && a.rol === "alumno" && (
              <label className="campo">
                <span><input type="checkbox" checked={!a.email_rebota} disabled={haciendo} onChange={(e) => hacer("emails", { enviar: e.target.checked })} /> Enviarle emails</span>
              </label>
            )}
            <dl className="al-datos">
              <div><dt>Plan</dt><dd>{f.suscripcion ? OPCION[f.suscripcion.opcion] ?? PLAN[a.plan ?? ""] : a.plan ? PLAN[a.plan] : "—"}</dd></div>
              <div><dt>Origen</dt><dd>{ORIGEN[a.origen] ?? a.origen}</dd></div>
              <div><dt>Alta</dt><dd>{fechaCorta(a.fecha_alta)}{a.semana ? ` · semana ${a.semana}` : ""}</dd></div>
              <div><dt>Fin de acceso</dt><dd>{a.acceso_gratis && !a.acceso_hasta ? "para siempre" : fechaCorta(a.acceso_hasta)}</dd></div>
              <div><dt>Último acceso</dt><dd suppressHydrationWarning>{haceCuanto(a.ultimo_acceso)}</dd></div>
              <div><dt>Maestro (30 días)</dt><dd>{f.maestro.total} preguntas · {f.maestro.conIa} con IA</dd></div>
              <div><dt>Simulador</dt><dd>{f.simulador.hoy} {f.simulador.hoy === 1 ? "llamada" : "llamadas"} hoy · {f.simulador.total} en total</dd></div>
              {f.suscripcion && <div><dt>Pago</dt><dd>{f.suscripcion.estado}{f.suscripcion.cuotas_total ? ` · ${f.suscripcion.cuotas_pagadas}/${f.suscripcion.cuotas_total} cuotas` : ""}</dd></div>}
              {f.stripeCustomer && <div><dt>Stripe</dt><dd><a href={`https://dashboard.stripe.com/customers/${encodeURIComponent(f.stripeCustomer)}`} target="_blank" rel="noopener noreferrer">Ver cliente →</a></dd></div>}
            </dl>
            {f.borrado && (
              <div className="al-bloque peligro">
                <h3>Pide que se borren sus datos</h3>
                <p>{fechaCorta(f.borrado.pedido_en)}{f.borrado.motivo ? ` · «${f.borrado.motivo}»` : ""}</p>
                {esAdmin && (
                  <div className="acciones">
                    <button type="button" className="btn-sec rojo" disabled={haciendo} onClick={() => borrado(true)}>Borrar cuenta y datos</button>
                    <button type="button" className="btn-sec" disabled={haciendo} onClick={() => borrado(false)}>Rechazar</button>
                  </div>
                )}
              </div>
            )}
          </section>

          <section role="tabpanel" id="fpp-avance" aria-labelledby="fp-avance" hidden={ver("avance")}>
            <h3 className="al-tit">Avance por módulo</h3>
            {!f.modulos.some((m) => m.hechas > 0) ? <p className="nota">Todavía no ha completado ninguna clase.</p> : (
              <div className="barras">
                {f.modulos.filter((m) => m.hechas > 0).map((m) => {
                  const p = m.total ? Math.round((100 * m.hechas) / m.total) : 0;
                  return <div key={m.codigo} className="barra-mod" title={m.titulo}><span className="mono">{m.codigo}</span><div className="barra"><div style={{ width: `${p}%` }} /></div><span>{p} %</span></div>;
                })}
              </div>
            )}
            <h3 className="al-tit">Entregables</h3>
            {f.entregables.length ? (
              <div className="lista-p">
                {f.entregables.map((e) => (
                  <div key={e.id}><Link href={`/admin/entregables?estado=${e.estado}&id=${e.id}`}>{e.clase}</Link><span className={`tipo ${ESTADO_ENT[e.estado]?.[1] ?? ""}`}>{ESTADO_ENT[e.estado]?.[0] ?? e.estado}</span></div>
                ))}
              </div>
            ) : <p className="nota">Todavía no ha enviado entregables.</p>}
          </section>

          {a.rol === "alumno" && (
            <section role="tabpanel" id="fpp-contrato" aria-labelledby="fp-contrato" hidden={ver("contrato")}>
              {f.onboarding?.datos_en ? (
                <dl className="al-datos">
                  <div><dt>Nombre completo</dt><dd>{f.onboarding.nombre_completo}</dd></div>
                  <div><dt>Dónde</dt><dd>{[f.onboarding.direccion, f.onboarding.ciudad, f.onboarding.pais].filter(Boolean).join(", ") || "—"}</dd></div>
                  <div><dt>Compra como</dt><dd>{f.onboarding.compra_como === "empresa" ? `Empresa · ${f.onboarding.empresa_nombre ?? ""}` : "Persona"}</dd></div>
                  <div><dt>DNI o pasaporte</dt><dd>{f.onboarding.dni ?? "—"}</dd></div>
                  {a.plan === "completo" && <div><dt>Programa (lo eligió él)</dt><dd>{f.onboarding.programa === "vip" ? "VIP" : f.onboarding.programa === "grupal" ? "Grupal" : "—"}{f.onboarding.forma_pago ? ` · ${f.onboarding.forma_pago === "plazos" ? "a plazos" : "pago único"}` : ""}</dd></div>}
                  <div><dt>Contrato</dt><dd>{f.contrato
                    ? <>Firmado el {new Date(f.contrato.firmado_en).toLocaleDateString("es-ES")} ({nombrePrograma(f.contrato.programa)}, {f.contrato.version}) · <a href={`/api/contratos/${f.contrato.id}/pdf`}>Descargar PDF</a></>
                    : "Sin firmar"}</dd></div>
                  {respuestasLegibles(f.onboarding.respuestas).map((r) => <Fragment key={r.pregunta}><div className="ancho"><dt>{r.pregunta}</dt><dd>{r.respuesta}</dd></div></Fragment>)}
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
            </section>
          )}

          {conAcciones && (
            <section role="tabpanel" id="fpp-acciones" aria-labelledby="fp-acciones" hidden={ver("acciones")}>
              <div className="al-bloque">
                <h3>Acceso</h3>
                <p>Si no puede entrar, reenvíale el email o pásale un enlace de un solo uso.</p>
                <div className="acciones">
                  <button type="button" className="btn-sec" disabled={haciendo} onClick={() => empezar(async () => { const r = await reenviarAcceso(a.id); setAviso(r.ok ? "Le llega el email para crear su contraseña." : r.error.mensaje); })}>Reenviar acceso</button>
                  <button type="button" className="btn-sec" disabled={haciendo} onClick={() => empezar(async () => {
                    const r = await enlaceAcceso(a.id);
                    if (!r.ok) return setAviso(r.error.mensaje);
                    setEnlace(r.datos.url);
                    const copiado = await navigator.clipboard?.writeText(r.datos.url).then(() => true, () => false);
                    setAviso(copiado ? "Enlace copiado. Pégaselo por WhatsApp: entra sin contraseña (un solo uso)." : "Copia el enlace de abajo y pégaselo por WhatsApp.");
                  })}>Copiar enlace de acceso</button>
                  {tiene
                    ? <button type="button" className="btn-sec" disabled={haciendo} onClick={() => hacer("pausar", {}, `¿Pausar el acceso de ${a.nombre}?`)}>Pausar</button>
                    : <button type="button" className="btn-sec" disabled={haciendo} onClick={() => hacer("reactivar")}>Reactivar</button>}
                </div>
                {enlace && (
                  <label className="campo">Enlace de acceso
                    <input type="text" readOnly value={enlace} onFocus={(e) => e.currentTarget.select()} />
                  </label>
                )}
              </div>
              <div className="al-bloque">
                <h3>Plan y fechas</h3>
                <p>Cambiar el plan aquí no toca Stripe: si tiene suscripción activa, te avisa «Cancélala en Stripe».</p>
                <div className="acciones">
                  <button type="button" className="btn-sec" aria-expanded={abierta === "plan"} onClick={() => { setAbierta("plan"); setValor(a.plan === "completo" ? "membresia" : "completo"); }}>Cambiar plan</button>
                  <button type="button" className="btn-sec" aria-expanded={abierta === "fin"} onClick={() => { setAbierta("fin"); setValor(a.acceso_hasta?.slice(0, 10) ?? ""); }}>Cambiar fecha de fin</button>
                  <button type="button" className="btn-sec" aria-expanded={abierta === "alta"} onClick={() => { setAbierta("alta"); setValor(a.fecha_alta.slice(0, 10)); }}>Cambiar fecha de alta</button>
                </div>
                {abierta && abierta !== "equipo" && (
                  <form className="acciones campo" onSubmit={(e) => { e.preventDefault(); hacer(abierta, abierta === "plan" ? { plan: valor } : abierta === "fin" ? { hasta: valor || null } : { desde: valor }); }}>
                    {abierta === "plan" ? (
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
              </div>
              <div className="al-bloque">
                <h3>Pasar al equipo</h3>
                <p>Sigue con su plan. Si lo quitas del equipo, vuelve a ser alumno.</p>
                <div className="al-roles" role="radiogroup" aria-label="Rol en el equipo">
                  {ROLES.map(([id, etq, txt]) => (
                    <label key={id}><input type="radio" name="rol-equipo" value={id} checked={abierta === "equipo" ? valor === id : id === "editor"} onChange={() => { setAbierta("equipo"); setValor(id); }} /><span><b>{etq}</b><small>{txt}</small></span></label>
                  ))}
                </div>
                <button type="button" className="btn" disabled={haciendo} onClick={() => {
                  const rol = abierta === "equipo" ? valor : "editor";
                  if (!window.confirm(`¿Pasar a ${a.nombre} al equipo como ${rol}? Conserva su plan; si lo quitas del equipo, vuelve a ser alumno.`)) return;
                  empezar(async () => {
                    const r = await pasarAlumnoAlEquipo(a.id, rol);
                    setAviso(r.ok ? `${a.nombre} ya es del equipo (${rol}). Lo ves en Panel → Equipo.` : r.error.mensaje);
                    if (r.ok) { setAbierta(""); router.refresh(); }
                  });
                }}>Pasar al equipo como {ROLES.find(([id]) => id === (abierta === "equipo" ? valor : "editor"))?.[1]}</button>
              </div>
              {certificados && <div className="al-bloque">{certificados}</div>}
              {a.estado !== "baja" && (
                <div className="al-bloque peligro">
                  <h3>Dar de baja</h3>
                  <p>Pierde el acceso; su progreso se guarda.</p>
                  <button type="button" className="btn-sec rojo" disabled={haciendo} onClick={() => hacer("baja", {}, `¿Dar de baja a ${a.nombre}? Pierde el acceso; su progreso se guarda.`)}>Dar de baja</button>
                </div>
              )}
            </section>
          )}
        </div>
      </aside>
    </>
  );
}
