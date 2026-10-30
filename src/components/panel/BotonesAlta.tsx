"use client";
// «Dar acceso gratis» y «Alta a mano» arriba de Alumnos, como la maqueta (panel-alumnos.html). Abren los formularios que ya
// existían en Solicitudes (Fase 1), sin cambiar su lógica.
import { useState } from "react";
import { FormAccesoGratis, FormAltaManual } from "./Solicitudes";

export function BotonesAlta() {
  const [abierto, setAbierto] = useState<"" | "gratis" | "alta">("");
  const alternar = (x: "gratis" | "alta") => setAbierto((a) => (a === x ? "" : x));
  return (
    <>
      <div className="barra-alta">
        <button type="button" className="btn-sec" aria-expanded={abierto === "gratis"} onClick={() => alternar("gratis")}>Dar acceso gratis</button>
        <button type="button" className="btn" aria-expanded={abierto === "alta"} onClick={() => alternar("alta")}>Alta a mano</button>
      </div>
      {abierto === "alta" && <FormAltaManual />}
      {abierto === "gratis" && <FormAccesoGratis />}
    </>
  );
}
