import { defineConfig, devices } from "@playwright/test";

const port = 3100;

// Requires a production build and a seeded database.
export default defineConfig({
  testDir: "./e2e",
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: { baseURL: `http://localhost:${port}` },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npm run start -- --port ${port}`,
    url: `http://localhost:${port}/api/health`,
    reuseExistingServer: false,
    // Fixed values, so the access-gate tests do not depend on the developer's .env.
    env: {
      MATCHER_ACCESS_CODE: "test-access-code-1234",
      AUTH_SECRET: "test-secret-with-enough-length",
      // A made-up key switches "Ask" on without any way to reach the AI service.
      GEMINI_API_KEY: "test-key-not-a-real-key",
      ASK_ENABLED: "true",
    },
  },
});
