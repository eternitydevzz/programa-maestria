"use client";
// Chat de Maestro: portada con sugerencias, conversación en streaming y caja para escribir.
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { Icon, type NombreIcono } from "@/components/Icon";

type Turno = { role: "user" | "assistant"; content: string; error?: boolean };

const SUGERENCIAS: { icono: NombreIcono; texto: string }[] = [
  { icono: "classroom", texto: "¿Qué tengo que entregar esta semana?" },
  { icono: "sistemas", texto: "¿Cuándo veo n8n y qué me llevo de ese módulo?" },
  { icono: "buscar", texto: "Resúmeme M04 en 5 puntos" },
  { icono: "trofeo", texto: "¿Qué sistema me sirve para vender webs a negocios?" },
];

// Negritas (**texto**), cursivas (*texto*) y códigos de módulo (M04, B01) convertidos en enlaces,
// también dentro de negritas y cursivas
function Enlinea({ texto }: { texto: string }) {
  const partes = texto.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\b[MB]\d{2}\b)/g);
  return (
    <>
      {partes.map((p, i) => {
        if (p.length > 4 && p.startsWith("**") && p.endsWith("**")) return <strong key={i}><Enlinea texto={p.slice(2, -2)} /></strong>;
        if (p.length > 2 && p.startsWith("*") && p.endsWith("*")) return <span key={i} className="enfasis"><Enlinea texto={p.slice(1, -1)} /></span>; // sin cursiva: énfasis en color
        if (/^[MB]\d{2}$/.test(p)) {
          const href = p.startsWith("B") ? "/calendario" : `/classroom/${p.toLowerCase()}`;
          return (
            <Link key={i} href={href} className="ref-modulo">
              {p}
            </Link>
          );
        }
        return p;
      })}
    </>
  );
}

// Markdown mínimo y seguro (sin innerHTML): párrafos y listas con "-" o "1."
function Respuesta({ texto }: { texto: string }) {
  const bloques: ReactNode[] = [];
  let lista: string[] = [];
  const cerrarLista = () => {
    if (lista.length) bloques.push(<ul key={`l${bloques.length}`}>{lista.map((l, i) => <li key={i}><Enlinea texto={l} /></li>)}</ul>);
    lista = [];
  };
  for (const linea of texto.split("\n")) {
    const item = linea.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/);
    if (item) {
      lista.push(item[1]);
      continue;
    }
    cerrarLista();
    const limpia = linea.replace(/^#+\s*/, "").trim();
    if (limpia) bloques.push(<p key={`p${bloques.length}`}><Enlinea texto={limpia} /></p>);
  }
  cerrarLista();
  return <>{bloques}</>;
}

function Orbe({ chico }: { chico?: boolean }) {
  return (
    <span className={`orbe${chico ? " chico" : ""}`} aria-hidden="true">
      <i />
    </span>
  );
}

export function Maestro() {
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [texto, setTexto] = useState("");
  const [pensando, setPensando] = useState(false);
  const finRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    finRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turnos]);

  const preguntar = async (pregunta: string) => {
    const limpia = pregunta.trim();
    if (!limpia || pensando) return;
    const historial: Turno[] = [...turnos.filter((t) => !t.error), { role: "user", content: limpia }];
    setTurnos([...historial, { role: "assistant", content: "" }]);
    setTexto("");
    setPensando(true);

    const escribir = (contenido: string, error = false) =>
      setTurnos((actual) => [...actual.slice(0, -1), { role: "assistant", content: contenido, error }]);

    try {
      const res = await fetch("/api/maestro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: historial.map(({ role, content }) => ({ role, content })) }),
      });
      if (!res.ok || !res.body) {
        escribir(await res.text().catch(() => "Maestro no pudo responder."), true);
        return;
      }
      const lector = res.body.getReader();
      const decodificador = new TextDecoder();
      let acumulado = "";
      for (;;) {
        const { done, value } = await lector.read();
        if (done) break;
        acumulado += decodificador.decode(value, { stream: true });
        escribir(acumulado);
      }
      if (!acumulado.trim()) escribir("Maestro no devolvió respuesta. Prueba de nuevo.", true);
    } catch {
      escribir("Sin conexión con Maestro. Revisa que el servidor esté encendido.", true);
    } finally {
      setPensando(false);
    }
  };

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void preguntar(texto);
  };
  const alTeclear = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void preguntar(texto);
    }
  };

  return (
    <div className="maestro">
      {turnos.length === 0 ? (
        <section className="maestro-portada aparece">
          <Orbe />
          <span className="mono">Herramientas IA · Tutor del programa</span>
          <h2>
            Hola Jose, soy <span className="degradado">Maestro</span>
          </h2>
          <p>Conozco los 17 módulos, las 206 clases, los activos y los sistemas. Pregúntame qué te toca, qué entregar o dónde ver algo.</p>
          <div className="sugerencias">
            {SUGERENCIAS.map((s, i) => (
              <button key={s.texto} type="button" className="sugerencia glass aparece" style={{ animationDelay: `${120 + i * 60}ms` }} onClick={() => preguntar(s.texto)}>
                <i>
                  <Icon nombre={s.icono} />
                </i>
                <span>{s.texto}</span>
                <Icon nombre="derecha" className="flecha" />
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section className="conversacion" aria-live="polite">
          <div className="conv-cab">
            <span>
              <Orbe chico /> Maestro
            </span>
            <button type="button" className="btn-sec" onClick={() => setTurnos([])} disabled={pensando}>
              Nueva conversación
            </button>
          </div>
          {turnos.map((t, i) =>
            t.role === "user" ? (
              <div key={i} className="burbuja yo">
                {t.content}
              </div>
            ) : (
              <div key={i} className={`respuesta${t.error ? " error" : ""}`}>
                <Orbe chico />
                <div className="respuesta-txt">
                  {t.content ? <Respuesta texto={t.content} /> : <span className="escribiendo" aria-label="Maestro está pensando"><i /><i /><i /></span>}
                </div>
              </div>
            ),
          )}
          <div ref={finRef} />
        </section>
      )}

      <form className="maestro-caja glass" onSubmit={enviar}>
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={alTeclear}
          placeholder="Pregúntale a Maestro…"
          rows={1}
          maxLength={4000}
          aria-label="Tu pregunta"
        />
        <button type="submit" className="enviar" disabled={pensando || !texto.trim()} aria-label="Enviar">
          <Icon nombre="enviar" />
        </button>
      </form>
      <p className="maestro-nota">Maestro usa IA (Claude) y puede equivocarse. Para dudas de tu caso, llévalas al directo del viernes.</p>
    </div>
  );
}
