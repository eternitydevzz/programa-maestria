"use client";
// /planes (plan principal §7.19): Club mensual o anual y programa completo único o a plazos, con la casilla de
// renuncia al desistimiento (UE) y los Términos antes de ir a Stripe. Sin reembolsos. Diseño de maquetas/planes.html.
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { OPCIONES, dolares, type OpcionPago } from "@/lib/pagos/precios";

const PLAZOS: OpcionPago[] = ["completo_unico", "completo_2m", "completo_3m", "completo_4s", "completo_8s"];
const INCLUYE_CLUB = ["Los 21 módulos: 6 abiertos desde el primer día y 1 nuevo cada semana", "La Biblioteca entera: rutas, guías, prompts, skills, MCP y herramientas", "Maestro: respuestas guardadas y 2 usos de IA al día", "Niveles, ranking y un certificado por nivel"];
const NO_CLUB = ["Episodios «solo programa completo»", "Sistemas, directos, entregables y Simulador"];
const INCLUYE_COMPLETO = ["Todo lo del Club, sin candados", "Los 9 Sistemas: repos privados de GitHub con su guía", "Directos lunes, miércoles y viernes a las 7 PM (Nueva York)", "Entregables revisados por el equipo", "Simulador de ventas (5 llamadas al día) y 10 usos de Maestro al día"];

export function Planes({ conSesion }: { conSesion: boolean }) {
  const [anual, setAnual] = useState(false);
  const [completo, setCompleto] = useState<OpcionPago>("completo_unico");
  const [elegida, setElegida] = useState<OpcionPago | null>(null);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  const pagar = async (form: FormData) => {
    if (!elegida) return;
    setError("");
    setEnviando(true);
    try {
      const res = await fetch("/api/pago/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opcion: elegida, email: form.get("email") || undefined, desistimiento: form.get("desistimiento") === "on", terminos: form.get("terminos") === "on" }),
      });
      const r = (await res.json().catch(() => null)) as { ok: boolean; datos?: { url: string }; error?: { mensaje: string } } | null;
      if (r?.ok && r.datos?.url) {
        window.location.assign(r.datos.url);
        return;
      }
      setError(r?.error?.mensaje ?? "No hemos podido abrir el pago. Inténtalo de nuevo.");
    } catch {
      setError("Sin conexión. Revisa tu internet e inténtalo de nuevo.");
    }
    setEnviando(false);
  };

  const club = OPCIONES[anual ? "club_anual" : "club_mensual"];
  const o = elegida ? OPCIONES[elegida] : null;

  return (
    <>
      <section className="planes-rejilla">
        <article className="plan glass">
          <span className="mono">Club Código Maestria</span>
          <h2>Membresía</h2>
          <div className="seg" role="group" aria-label="Periodo">
            <button type="button" aria-pressed={!anual} onClick={() => setAnual(false)}>Mensual</button>
            <button type="button" aria-pressed={anual} onClick={() => setAnual(true)}>Anual</button>
          </div>
          <div className="precio">
            <b>{dolares(club.centimos)}</b>
            <span>{anual ? "al año · o $47 al mes" : "al mes · o $470 al año"}</span>
          </div>
          <ul className="incluye">
            {INCLUYE_CLUB.map((t) => <li key={t}>{t}</li>)}
            {NO_CLUB.map((t) => <li key={t} className="no">{t}</li>)}
          </ul>
          <button type="button" className="btn-sec ancho" onClick={() => setElegida(club.id)}>Unirme al Club <Icon nombre="derecha" /></button>
        </article>

        <article className="plan plan-oscuro">
          <span className="mono">Programa completo</span>
          <h2>Todo, durante 6 meses</h2>
          <div className="precio">
            <b>$1.997</b>
            <span>pago único · o a plazos</span>
          </div>
          <div className="formas" role="radiogroup" aria-label="Forma de pago">
            {PLAZOS.map((id) => {
              const x = OPCIONES[id];
              return (
                <label key={id} className={`forma${completo === id ? " si" : ""}`}>
                  <input type="radio" name="forma" checked={completo === id} onChange={() => setCompleto(id)} />
                  {x.cuotas ? `${x.cuotas} cuotas ${x.intervalo === "week" ? "a la semana" : "al mes"}` : "Pago único"}
                  <b>{x.cuotas ? `${x.cuotas} × ${dolares(x.centimos)}` : dolares(x.centimos)}</b>
                </label>
              );
            })}
          </div>
          <ul className="incluye">{INCLUYE_COMPLETO.map((t) => <li key={t}>{t}</li>)}</ul>
          <button type="button" className="btn ancho" onClick={() => setElegida(completo)}>Empezar el programa completo <Icon nombre="derecha" /></button>
        </article>
      </section>

      {o && (
        <form action={pagar} className="pagar glass" id="pagar">
          <span className="mono">Antes de pagar</span>
          <h3>{o.nombre} · {o.cuotas ? `${o.cuotas} × ${dolares(o.centimos)}` : dolares(o.centimos)}</h3>
          {!conSesion && (
            <label className="campo">
              <span>Email</span>
              <input name="email" type="email" autoComplete="email" required maxLength={200} placeholder="tu@email.com" />
            </label>
          )}
          <label className="casilla">
            <input type="checkbox" name="desistimiento" required />
            <span>Pido que el acceso empiece ya y acepto que por eso pierdo el <Link href="/terminos#desistimiento">derecho de desistimiento</Link>. Sé cómo son los <Link href="/terminos#reembolsos">reembolsos</Link>: en el Club no hay; en el programa completo, los de su contrato (14 días de prueba).</span>
          </label>
          <label className="casilla">
            <input type="checkbox" name="terminos" required />
            <span>Acepto los <Link href="/terminos">Términos</Link> y la <Link href="/privacidad">Privacidad</Link>.</span>
          </label>
          <p className="login-error" role="alert">{error}</p>
          <button type="submit" className="btn ancho" disabled={enviando}>{enviando ? "Abriendo el pago…" : "Ir al pago seguro con Stripe"} {!enviando && <Icon nombre="derecha" />}</button>
          <p className="nota">Sin reembolsos. En el Club puedes cancelar cuando quieras y conservas el acceso hasta el final del periodo pagado.</p>
        </form>
      )}
    </>
  );
}
