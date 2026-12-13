import { defineConfig, devices } from "@playwright/test";

const PORT = 8100;

export default defineConfig({
  testDir: "tests",
  use: { baseURL: `http://127.0.0.1:${PORT}` },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // The built image, on a fresh database each run.
    command: `docker build -t tool-lending:e2e .. && docker run --rm -e HOST=0.0.0.0 -e PORT=8000 -e DATABASE_PATH=/tmp/e2e.db -e FAST_PASSWORD_HASH=1 -p 127.0.0.1:${PORT}:8000 tool-lending:e2e`,
    url: `http://127.0.0.1:${PORT}/`,
    timeout: 300_000,
    reuseExistingServer: false,
    gracefulShutdown: { signal: "SIGTERM", timeout: 5_000 },
  },
});
