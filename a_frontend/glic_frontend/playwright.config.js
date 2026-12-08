import { defineConfig } from "@playwright/test";

/**
 * Testes E2E do fluxo principal: login → tela de vendas → nova venda → comprovante.
 * Evidências (vídeo, prints, trace, relatório e dashboard) ficam em e2e/evidencias/.
 */
const FRONTEND = "http://127.0.0.1:5173";
const BACKEND = "http://localhost:8080";

export default defineConfig({
  testDir: "./e2e/tests",
  outputDir: "./e2e/.resultados",
  globalSetup: "./e2e/preparar-evidencias.mjs",
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [
    ["list"],
    ["html", { outputFolder: "./e2e/evidencias/relatorio", open: "never" }],
    ["./e2e/reporter-evidencias.mjs"]
  ],
  use: {
    baseURL: FRONTEND,
    channel: "chrome",
    viewport: { width: 1366, height: 768 },
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    video: { mode: "on", size: { width: 1366, height: 768 } },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    launchOptions: { slowMo: 400 }
  },
  webServer: [
    {
      command: "node e2e/servidor-backend.mjs",
      url: `${BACKEND}/produtos`,
      reuseExistingServer: true,
      timeout: 240_000,
      stdout: "ignore",
      stderr: "pipe"
    },
    {
      command: "npm run dev -- --host 127.0.0.1 --port 5173 --strictPort",
      url: FRONTEND,
      reuseExistingServer: true,
      timeout: 60_000
    }
  ]
});
