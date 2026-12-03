import type { Metadata } from "next";
import { DM_Sans, Inter, JetBrains_Mono } from "next/font/google";
import { AvisoCookies } from "@/components/AvisoCookies";
import { SCRIPT_MENU } from "@/lib/menu-plegado";
import "@/styles/base.css";
import "@/styles/shell.css";
import "@/styles/classroom.css";
import "@/styles/sistemas.css";
import "@/styles/guia-visual.css";
import "@/styles/comunidad.css";
import "@/styles/maestro.css";
import "@/styles/login.css";
import "@/styles/panel.css";
import "@/styles/planes.css";
import "@/styles/popup.css";
import "@/styles/clase.css";
import "@/styles/ui.css";
import "@/styles/premium.css";
import "@/styles/biblioteca-original.css";
import "@/styles/guia-original.css";
import "@/styles/guia-ajustes.css";
import "@/styles/inicio.css";
import "@/styles/ranking.css";
import "@/styles/notificaciones.css";
import "@/styles/entregables.css";
import "@/styles/equipo.css";
import "@/styles/panel-b.css";
import "@/styles/biblioteca.css";
import "@/styles/buscador.css";
import "@/styles/niveles.css";
import "@/styles/onboarding.css";
import "@/styles/calendario-b.css";
import "@/styles/simulador.css";
import "@/styles/notas.css";
import "@/styles/tareas.css";
import "@/styles/oleada4.css";
import "@/styles/avisos.css";
import "@/styles/aviso-admin.css";
import "@/styles/carreras.css";
import "@/styles/legal.css";
import "@/styles/genesis.css";   // rebranding (3 dic): va la última para ganar a las demás

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const dm = DM_Sans({ variable: "--font-dm", subsets: ["latin"], weight: ["300", "400", "500", "600", "700"] });
const mono = JetBrains_Mono({ variable: "--font-mono", subsets: ["latin"], weight: ["500", "600", "700"] });

export const metadata: Metadata = {
  title: { default: "Código Maestria", template: "%s · Código Maestria" },
  description: "Plataforma de alumnos de Código Maestria.",
  robots: { index: false, follow: false },
};

// Aplica el tema guardado antes de pintar, para que no parpadee
const SCRIPT_TEMA = `try{var t=localStorage.getItem("cm-tema");if(t)document.documentElement.dataset.tema=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" data-tema="oscuro" className={`${inter.variable} ${dm.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
        {/* Menú plegado antes de pintar: si no, se encogía al cargar y estrujaba «Tu avance» (28 nov) */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_MENU }} />
      </head>
      <body>
        {children}
        <AvisoCookies />
      </body>
    </html>
  );
}
