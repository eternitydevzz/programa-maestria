import type { Metadata } from "next";
import { Calendario } from "@/components/calendario/Calendario";

export const metadata: Metadata = { title: "Calendario" };

export default function PaginaCalendario() {
  return <Calendario />;
}
