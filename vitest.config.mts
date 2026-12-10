import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
    // Unit tests target the logic in src/lib. Pages and components are covered by the browser tests.
    coverage: {
      provider: "v8",
      reporter: ["text", "text-summary", "lcov"],
      include: ["src/lib/**/*.{ts,tsx}"],
      exclude: ["**/*.test.{ts,tsx}", "src/generated/**"],
      // A floor a few points under today's figure, so coverage cannot drop without notice.
      thresholds: { statements: 60, branches: 60, functions: 65, lines: 60 },
    },
  },
});
