import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Rule tests only need the @ alias; the app's own Vite config stays out of the test run.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["src/test/**/*.test.ts"] },
});
