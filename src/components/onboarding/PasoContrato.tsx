"use client";
// Paso 2 de «Antes de empezar» (solo el completo): el contrato entero con sus datos, las casillas y el nombre escrito
// como firma. Antes de firmar puede descargarlo en PDF (cláusula 8.3). La empresa firma sola con la misma fecha.
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Icon } from "@/components/Icon";
import { firmarContrato } from "@/lib/acciones/onboarding";
import type { Anexo } from "@/lib/contratos/anexo";
import type { TextoContrato } from "@/lib/contratos/textos";
import type { Resultado } from "@/lib/validacion";
import { useListo } from "./PasoDatos";

const usd = (c: number) => `USD ${(c / 100).toLocaleString("en-US", { minimumFractionDigits: c % 100 ? 2 : 0 })}`;

function AnexoA({ a, programa }: { a: Anexo; programa: string }) {
  const cuotas = a.cuotas.length ? a.cuotas.map((c) => `${c.fecha}: ${usd(c.centimos)}`).join(" · ") : "A plazos acordados con el equipo";
  return (
    <dl className="antes-anexo">
      <div><dt>Participante</dt><dd>{a.participante.nombre} · {a.participante.email} · {a.participante.telefono}</dd></div>
      <div><dt>Contratante</dt><dd>{a.contratante.tipo === "empresa" ? `${a.contratante.empresa}${a.contratante.cargo ? ` (${a.contratante.cargo})` : ""}` : "Tú mismo"}</dd></div>
      <div><dt>Domicilio</dt><dd>{a.domicilio}</dd></div>
      <div><dt>Programa y precio</dt><dd>Código Maestria {programa} · {usd(a.precioTotal)}</dd></div>
      <div><dt>Plazo</dt><dd>Del {a.activacion} al {a.fin}</dd></div>
      <div><dt>Pago</dt><dd>{a.formaPago === "unico" ? "Único" : "Cuotas"} · {cuotas}</dd></div>
    </dl>
  );
}

export function PasoContrato({ texto, anexo, nombreCompleto }: { texto: TextoContrato; anexo: Anexo; nombreCompleto: string }) {
  const [r, setR] = useState<Resultado | null>(null);
  const [enviando, empezar] = useTransition();
  const router = useRouter();
  const listo = useListo();
  const programa = texto.programa === "vip" ? "VIP" : "Grupal";
  const cargos = anexo.formaPago === "plazos" && anexo.cuotas.length > 0;

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    empezar(async () => {
      const res = await firmarContrato(null, form);
      setR(res);
      if (res.ok) router.refresh();
    });
  }

  return (
    <form className="antes-form" method="post" onSubmit={enviar}>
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
      <label className="antes-casilla"><input type="checkbox" name="prueba" required /> Entiendo la prueba de 14 días y los requisitos de la garantía</label>
      <label className="antes-casilla"><input type="checkbox" name="electronico" required /> Acepto firmar y recibir este contrato y sus avisos en formato electrónico</label>
      {cargos && <label className="antes-casilla"><input type="checkbox" name="cargos" required /> Autorizo los cargos de las cuotas del Anexo A</label>}
      <label><span>Escribe tu nombre completo para firmar ({nombreCompleto})</span><input name="nombre_firma" required minLength={3} maxLength={120} autoComplete="off" /></label>
      <p className="antes-nota">Por AdaptWaves LLC firma Cristian Ortiz, representante autorizado, con la misma fecha. Recibirás una copia por email y la tendrás en tu perfil.</p>
      <p className="login-error" role="alert" aria-live="polite">{r && !r.ok ? r.error.mensaje : ""}</p>
      <button type="submit" className="btn" disabled={enviando || !listo}>{enviando ? "Firmando…" : "Firmar contrato"} {!enviando && <Icon nombre="derecha" />}</button>
    </form>
  );
}
