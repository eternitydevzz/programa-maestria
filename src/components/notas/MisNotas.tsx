"use client";
// «Mis notas» (§7.11): las notas del alumno agrupadas por módulo, con buscador y chips por módulo, como la Biblioteca.
// Cada tarjeta enlaza a su clase (allí se editan, en la pestaña «Mis notas»).
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { BuscadorSeccion, coincide } from "@/components/ui/BuscadorSeccion";
import { Chip, Chips } from "@/components/ui/Chips";
import { agruparPorModulo, trozo } from "@/lib/contenido/notas";
import type { MiNota } from "@/lib/datos/notas";

// En la zona del perfil (igual en el servidor y en el navegador: sin saltos al hidratar)
const fecha = (iso: string, zona: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric", timeZone: zona });

export function MisNotas({ notas, zona }: { notas: MiNota[]; zona: string }) {
  const [busca, setBusca] = useState("");
  const [modulo, setModulo] = useState("");
  const todos = agruparPorModulo(notas);
  const vista = agruparPorModulo(
    notas.filter((n) => (!modulo || n.modulo.codigo === modulo) && coincide(`${n.texto} ${n.clase.titulo} ${n.modulo.titulo} ${n.modulo.codigo}`, busca)),
  );

  if (!notas.length) {
    return (
      <section className="notas-vacio glass">
        <Icon nombre="libro" />
        <h3>Todavía no tienes notas</h3>
        <p>En cada clase hay una pestaña «Mis notas» que se guarda sola. Lo que escribas allí aparece aquí, ordenado por módulo.</p>
        <Link className="btn" href="/classroom">Ir al Classroom <Icon nombre="derecha" /></Link>
      </section>
    );
  }

  return (
    <>
      <div className="notas-filtros">
        <BuscadorSeccion valor={busca} onCambio={setBusca} placeholder="Buscar en tus notas" sinResultados={!vista.length} />
        <Chips etiqueta="Módulo">
          <Chip activo={!modulo} contador={notas.length} onClick={() => setModulo("")}>Todas</Chip>
          {todos.map((g) => (
            <Chip key={g.modulo.codigo} activo={modulo === g.modulo.codigo} contador={g.notas.length} onClick={() => setModulo(g.modulo.codigo)}>
              {g.modulo.codigo}
            </Chip>
          ))}
        </Chips>
      </div>

      {vista.map((g) => (
        <section key={g.modulo.codigo} className="notas-mod">
          <div className="notas-mod-tit">
            <span className="mono">{g.modulo.codigo}</span>
            <h3>{g.modulo.titulo}</h3>
            <small>{g.notas.length} {g.notas.length === 1 ? "nota" : "notas"}</small>
          </div>
          <div className="notas-lista">
            {g.notas.map((n) => (
              <Link key={n.claseId} className="nota glass tarjeta" href={`/classroom/${n.modulo.slug}/${n.clase.num}`}>
                <span className="mono">{n.modulo.codigo} · Clase {n.clase.num}</span>
                <h4>{n.clase.titulo}</h4>
                <p>{trozo(n.texto)}</p>
                <small>Editada el {fecha(n.actualizada, zona)} · Ir a la clase →</small>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
