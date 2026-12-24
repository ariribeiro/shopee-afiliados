import { defineConfig, devices } from "@playwright/test";

const port = 3100;

// Roda contra o build de produção: execute `npm run build` antes.
export default defineConfig({
  testDir: "e2e",
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://localhost:${port}` },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "celular", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npm start -- --port ${port}`,
    url: `http://localhost:${port}`,
    env: { PRODUCT_SOURCE: "mock" },
  },
});
