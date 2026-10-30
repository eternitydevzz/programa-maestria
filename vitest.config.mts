import { defineConfig } from "vitest/config";

// .tsx: pruebas de los componentes de src/components/ui/ renderizados a HTML en el servidor

export default defineConfig({
  test: { include: ["src/**/*.test.ts", "src/**/*.test.tsx"], environment: "node" },
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
});
