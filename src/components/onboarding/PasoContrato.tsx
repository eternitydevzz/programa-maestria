"use client";
// Paso «Tu contrato» de «Antes de empezar» (todos los alumnos, también el Club: 5b): el contrato entero con sus datos, las
// casillas y el nombre escrito como firma. Antes de firmar puede descargarlo en PDF (cláusula 8.3). Al pulsar «Firmar»
// sale el aviso de datos falsos con «Revisar» o «Firmar» (5b, texto exacto de Cristian). La empresa firma con la misma fecha.
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { Icon } from "@/components/Icon";
import { firmarContrato } from "@/lib/acciones/onboarding";
import { pagoDe, plazoDe, type Anexo } from "@/lib/contratos/anexo";
import { nombrePrograma, type TextoContrato } from "@/lib/contratos/textos";
import type { Resultado } from "@/lib/validacion";
import { useListo } from "./PasoDatos";

const usd = (c: number) => `USD ${(c / 100).toLocaleString("en-US", { minimumFractionDigits: c % 100 ? 2 : 0 })}`;

// Texto exacto de Cristian (5b, 30 nov)
export const AVISO_DATOS_FALSOS = "Cualquier dato falso será motivo de reembolso y expulsión inmediata, bloqueado para siempre de Código Maestria. ¿Quieres revisar mejor la información?";

function AnexoA({ a, programa }: { a: Anexo; programa: string }) {
  return (
    <dl className="antes-anexo">
      <div><dt>Participante</dt><dd>{a.participante.nombre} · {a.participante.email} · {a.participante.telefono}</dd></div>
      <div><dt>Contratante</dt><dd>{a.contratante.tipo === "empresa" ? `${a.contratante.empresa}${a.contratante.cargo ? ` (${a.contratante.cargo})` : ""}` : "Tú mismo"}</dd></div>
      <div><dt>Domicilio</dt><dd>{a.domicilio}</dd></div>
      <div><dt>Programa y precio</dt><dd>Código Maestria {programa}{a.programa === "club" ? "" : ` · ${usd(a.precioTotal)}`}</dd></div>
      <div><dt>Plazo</dt><dd>{plazoDe(a)}</dd></div>
      <div><dt>Pago</dt><dd>{pagoDe(a)}</dd></div>
    </dl>
  );
}

export function PasoContrato({ texto, anexo, nombreCompleto }: { texto: TextoContrato; anexo: Anexo; nombreCompleto: string }) {
  const [r, setR] = useState<Resultado | null>(null);
  const [enviando, empezar] = useTransition();
  const router = useRouter();
  const listo = useListo();
  const programa = nombrePrograma(texto.programa);
  const cargos = anexo.formaPago === "plazos" && anexo.cuotas.length > 0;
  const aviso = useRef<HTMLDialogElement>(null);
  const formulario = useRef<HTMLFormElement>(null);

  // «Firmar contrato» abre el aviso; solo su «Firmar» envía de verdad
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    aviso.current?.showModal();
  }
  function firmar() {
    aviso.current?.close();
    if (!formulario.current) return;
    const form = new FormData(formulario.current);
    empezar(async () => {
      const res = await firmarContrato(null, form);
      setR(res);
      if (res.ok) router.refresh();
    });
  }

  return (
    <form className="antes-form" method="post" onSubmit={enviar} ref={formulario}>
      <p className="antes-intro">Lee tu contrato de Código Maestria {programa}. Si prefieres leerlo con calma, descárgalo en PDF.</p>
      <a className="btn-sec antes-descarga" href="/api/contratos/borrador" target="_blank" rel="noopener"><Icon nombre="descarga" /> Descargar contrato</a>
      <article className="antes-contrato" tabIndex={0} aria-label={texto.titulo}>
        <h2>{texto.titulo}</h2>
        {texto.secciones.map((s) => (
          <section key={s.num}>
            <h3>{s.num}. {s.titulo}</h3>
            {texto.clausulas.filter((c) => c.num.split(".")[0] === s.num).map((c) => (
              <p key={c.num}><b>{c.num} {c.titulo}.</b> {c.texto}</p>
            ))}
          </section>
        ))}
        <section>
          <h3>Anexo A — Inscripción y pago</h3>
          <AnexoA a={anexo} programa={programa} />
        </section>
        <p className="antes-version">Versión {texto.version}</p>
      </article>

      <label className="antes-casilla"><input type="checkbox" name="leido" required /> He leído el contrato completo y lo acepto</label>
      <label className="antes-casilla"><input type="checkbox" name="prueba" required /> {texto.programa === "club"
        ? "Entiendo que no hay reembolsos y que puedo cancelar la suscripción cuando quiera"
        : "Entiendo la prueba de 14 días y los requisitos de la garantía"}</label>
      <label className="antes-casilla"><input type="checkbox" name="electronico" required /> Acepto firmar y recibir este contrato y sus avisos en formato electrónico</label>
      {cargos && <label className="antes-casilla"><input type="checkbox" name="cargos" required /> Autorizo los cargos de las cuotas del Anexo A</label>}
      <label><span>Escribe tu nombre completo para firmar ({nombreCompleto})</span><input name="nombre_firma" required minLength={3} maxLength={120} autoComplete="off" /></label>
      <p className="antes-nota">Por AdaptWaves LLC firma Cristian Ortiz, representante autorizado, con la misma fecha. Recibirás una copia por email y la tendrás en tu perfil.</p>
      <p className="login-error" role="alert" aria-live="polite">{r && !r.ok ? r.error.mensaje : ""}</p>
      <button type="submit" className="btn" disabled={enviando || !listo}>{enviando ? "Firmando…" : "Firmar contrato"} {!enviando && <Icon nombre="derecha" />}</button>
      <dialog ref={aviso} className="antes-aviso" aria-labelledby="antes-aviso-texto">
        <p id="antes-aviso-texto">{AVISO_DATOS_FALSOS}</p>
        <div className="antes-aviso-botones">
          <button type="button" className="btn-sec" onClick={() => aviso.current?.close()} autoFocus>Revisar</button>
          <button type="button" className="btn" onClick={firmar}>Firmar</button>
        </div>
      </dialog>
    </form>
  );
}
