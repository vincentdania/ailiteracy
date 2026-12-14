import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  esbuild: { jsx: "automatic" },
  test: {
    environment: "node",
    globals: true,
    include: ["tests/unit/**/*.test.{ts,tsx}", "tests/integration/**/*.test.ts"],
    setupFiles: ["tests/setup.ts"],
    // Integration tests share one database, so run files one at a time.
    fileParallelism: false,
    // next-auth imports "next/server" without an extension; bundling it lets Vite resolve that.
    server: { deps: { inline: ["next-auth"] } },
  },
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
});
