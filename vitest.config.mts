import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// .tsx: pruebas de los componentes de src/components/ui/ renderizados a HTML en el servidor
// fileURLToPath y no .pathname: en Windows .pathname da «/C:/…» y convierte los espacios en %20 (la carpeta
// «academia maestria» rompía todos los imports con @/)

export default defineConfig({
  test: { include: ["src/**/*.test.ts", "src/**/*.test.tsx"], environment: "node" },
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
