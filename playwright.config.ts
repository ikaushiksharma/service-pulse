import { defineConfig, devices } from "@playwright/test";

const port = 3100;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "tests",
  use: { ...devices["Desktop Chrome"], baseURL },
  webServer: {
    command: "npm start",
    url: `${baseURL}/api/metadata`,
    env: { PORT: String(port), HOST: "127.0.0.1" },
    gracefulShutdown: { signal: "SIGTERM", timeout: 5000 },
  },
});
