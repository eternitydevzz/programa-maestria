import type { Metadata } from "next";
import { PortadaD } from "@/components/ui/PortadaD";
import { Suspense } from "react";
import { AjustesEmails } from "@/components/panel/AjustesEmails";
import { AjustesIAPanel } from "@/components/panel/AjustesIAPanel";
import { AjustesPanel } from "@/components/panel/AjustesPanel";
import { AjustesNivelesPanel } from "@/components/niveles/PanelNiveles";
import { EMAILS } from "@/lib/correo/catalogo";
import { exigirRol } from "@/lib/dal";
import { leerAjustesEmails } from "@/lib/datos/panel";

export const metadata: Metadata = { title: "Ajustes" };

// Solo el admin: Emails, Niveles (Fase 8), Maestro, Simulador e IA (C3) y planes, puntos, directos y popup (§8.8)
async function Contenido() {
  await exigirRol("admin");
  return (
    <>
      <AjustesEmails emails={EMAILS} {...await leerAjustesEmails()} />
      <AjustesNivelesPanel />
      <AjustesIAPanel />
      <AjustesPanel />
    </>
  );
}

export default function PaginaAjustes() {
  return (
    <>
      <PortadaD etiqueta="Panel" titulo="Ajustes" texto="Secciones, emails, IA y todo lo que se puede cambiar sin tocar código." />
      <Suspense fallback={<p className="cargando">Cargando los ajustes…</p>}>
        <Contenido />
      </Suspense>
    </>
  );
}
