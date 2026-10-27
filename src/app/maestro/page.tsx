import type { Metadata } from "next";
import { Maestro } from "@/components/maestro/Maestro";

export const metadata: Metadata = { title: "Maestro" };

export default function PaginaMaestro() {
  return <Maestro />;
}
