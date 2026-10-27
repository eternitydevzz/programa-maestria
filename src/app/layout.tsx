import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Suspense } from "react";
import { AvanceTarjeta } from "@/components/Progreso";
import { Shell } from "@/components/Shell";
import { leerPrograma, totalClases } from "@/lib/datos";
import { SEMANA_ACTUAL, TOTAL_SEMANAS } from "@/lib/tipos";
import "@/styles/base.css";
import "@/styles/shell.css";
import "@/styles/classroom.css";
import "@/styles/sistemas.css";
import "@/styles/comunidad.css";
import "@/styles/maestro.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const mono = JetBrains_Mono({ variable: "--font-mono", subsets: ["latin"], weight: ["500", "600", "700"] });

export const metadata: Metadata = {
  title: { default: "Código MaestrIA", template: "%s · Código MaestrIA" },
  description: "Plataforma de alumnos del Sistema MaestrIA 2X.",
  robots: { index: false, follow: false },
};

// Aplica el tema guardado antes de pintar, para que no parpadee
const SCRIPT_TEMA = `try{var t=localStorage.getItem("cm-tema");if(t)document.documentElement.dataset.tema=t}catch(e){}`;

async function Avance() {
  const { modulos } = await leerPrograma();
  return <AvanceTarjeta total={totalClases(modulos)} semana={SEMANA_ACTUAL} semanas={TOTAL_SEMANAS} />;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  const avance = (
    <Suspense fallback={<AvanceTarjeta total={0} semana={SEMANA_ACTUAL} semanas={TOTAL_SEMANAS} />}>
      <Avance />
    </Suspense>
  );
  return (
    <html lang="es" data-tema="claro" className={`${inter.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body>
        <Shell avance={avance}>{children}</Shell>
      </body>
    </html>
  );
}
