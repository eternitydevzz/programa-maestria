import type { Metadata } from "next";
import { Suspense } from "react";
import { AjustesEmails } from "@/components/panel/AjustesEmails";
import { EMAILS } from "@/lib/correo/catalogo";
import { exigirRol } from "@/lib/dal";
import { leerAjustesEmails } from "@/lib/datos/panel";

export const metadata: Metadata = { title: "Ajustes" };

// Solo el admin. En esta fase, solo Emails (Cristian, 31 oct)
async function Contenido() {
  await exigirRol("admin");
  return <AjustesEmails emails={EMAILS} {...await leerAjustesEmails()} />;
}

export default function PaginaAjustes() {
  return (
    <>
      <div className="titulo-sec primero">
        <div>
          <span className="mono">Panel</span>
          <h2>Ajustes</h2>
        </div>
      </div>
      <Suspense fallback={<p className="cargando">Cargando los ajustes…</p>}>
        <Contenido />
      </Suspense>
    </>
  );
}
