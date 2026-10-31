// Verificación pública de un certificado (plan §7.15, técnico §3.6): con el código dice el nombre, el nivel y la fecha.
// Sin sesión (ruta pública, rutas.ts). verificar_certificado() nunca devuelve ids ni emails; un código mal formado
// ni se busca.
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { CreditosInsignias } from "@/components/niveles/CreditosInsignias";
import { Insignia } from "@/components/niveles/Insignia";
import type { ClaveNivel } from "@/lib/niveles/insignias";
import { codigoValido, fechaLarga } from "@/lib/niveles/niveles";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Verificar certificado", robots: { index: false } };

type Verificado = { nombre: string; nivel: ClaveNivel; nivel_nombre: string; fecha: string };

async function Resultado({ params }: { params: Promise<{ codigo: string }> }) {
  await connection(); // se comprueba en cada petición: nada de esto se prerenderiza (Cache Components)
  const codigo = codigoValido((await params).codigo);
  let v: Verificado | null = null;
  if (codigo) {
    const supabase = await clienteServidor();
    const { data } = await supabase.rpc("verificar_certificado", { p_codigo: codigo }).maybeSingle<Verificado>();
    v = data ?? null;
  }
  if (!v || !codigo) {
    return (
      <section className="verif glass">
        <span className="tipo rojo">No encontrado</span>
        <h1>No encontramos ese certificado</h1>
        <p>Revisa el código: son 10 letras y números, como aparece abajo a la derecha del certificado.</p>
      </section>
    );
  }
  return (
    <section className="verif glass">
      <Insignia clave={v.nivel} tam={96} titulo={v.nivel_nombre} />
      <span className="tipo verde">✓ Certificado verificado</span>
      <h1>Certificado de {v.nivel_nombre}</h1>
      <dl>
        <div><dt>Otorgado a</dt><dd>{v.nombre}</dd></div>
        <div><dt>Nivel</dt><dd>{v.nivel_nombre}</dd></div>
        <div><dt>Fecha</dt><dd>{fechaLarga(`${v.fecha}T12:00:00Z`)}</dd></div>
        <div><dt>Código</dt><dd className="cod">{codigo}</dd></div>
      </dl>
      <p>Emitido por Código Maestria al alcanzar este nivel en el programa para Vender Sistemas IA en USA.</p>
    </section>
  );
}

export default function VerificarCertificado({ params }: PageProps<"/certificado/[codigo]">) {
  return (
    <main className="publica">
      <div className="fondo" />
      <div className="publica-cab">
        <Link href="/" className="login-marca">
          <i>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marca/logo.png" alt="" />
          </i>
          <span>Código Maestr<b>IA</b></span>
        </Link>
      </div>
      <Suspense fallback={<section className="verif glass"><p className="cargando">Comprobando…</p></section>}>
        <Resultado params={params} />
      </Suspense>
      <footer className="publica-pie">
        <span>Código Maestria</span>
        <CreditosInsignias />
      </footer>
    </main>
  );
}
