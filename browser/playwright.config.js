/**
 * OPS-112 — critical panel browser smoke flows.
 *
 * Real stack only: the specs drive the Vite dev server of THIS repo which
 * talks to a REAL backend (salamat_backend) on real PostgreSQL + Redis.
 * No MSW, no route interception, no fixture JSON — if the backend is not
 * up, the suite fails (that is the contract).
 *
 * Run (from salamat_panel), with this repo's dev server already up on 3001
 * (`npm start` — see scripts/start.js, which defaults PORT to 3001):
 *   E2E_API_URL=http://127.0.0.1:3300 npm run test:browser
 *
 * The environment must provide the same DB the backend uses so the
 * global setup can seed deterministic actors directly (the backend e2e
 * suites use the identical seeding approach).
 */
const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: __dirname,
  globalSetup: require.resolve("./global-setup.js"),
  globalTeardown: require.resolve("./global-teardown.js"),
  timeout: 120_000,
  expect: { timeout: 10_000 },
  workers: 1, // one shared database + deterministic seed
  retries: 0,
  reporter: [["list"]],
  use: {
    headless: true,
    baseURL: process.env.E2E_PANEL_URL ?? "http://127.0.0.1:3001",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
});
