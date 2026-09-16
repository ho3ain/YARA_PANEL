/**
 * Development server launcher — the panel runs on port **3001**.
 *
 * WHY A SCRIPT AND NOT `PORT=3001 react-scripts start`
 * An inline `PORT=...` prefix is POSIX-shell syntax: it silently does nothing
 * in `cmd.exe` on Windows, where the panel would come up on 3000 again — the
 * backend's port, and the collision the whole setup is meant to avoid. Setting
 * the variable in node before spawning works identically on every platform and
 * adds no dependency (no cross-env).
 *
 * WHY NOT A COMMITTED `.env`
 * The project's convention is that `.env*` files are never committed
 * (see .env.example). A tracked `.env` holding PORT would also be loaded into
 * the *test* environment and into production builds, which is not what a dev
 * server port is for.
 *
 * BEHAVIOUR
 *   - an explicit PORT in the environment always wins (nothing is clobbered);
 *   - otherwise PORT defaults to 3001;
 *   - react-scripts is spawned with the resolved binary path (no shell, no
 *     npx), with stdio inherited and its exit code / signals propagated, so
 *     Ctrl-C and CI failures behave exactly as before;
 *   - if no REACT_APP_API_URL can be discovered, a single honest warning is
 *     printed and the server STILL STARTS: the runtime gate lives in
 *     src/api/client.js, which throws in the browser with a Persian message.
 *     This script changes no existing behaviour — it only makes the cause
 *     visible before you open the browser.
 */
const { spawn } = require("child_process");

const { loadEnvFiles } = require("./env-files");

const DEFAULT_PORT = "3001";

const port = (process.env.PORT || "").trim() || DEFAULT_PORT;
const portSource = (process.env.PORT || "").trim() ? "PORT from the environment" : "default";

// CRA inlines REACT_APP_* at compile time, so the dev server reads the same
// files; resolve them here only to warn early. NODE_ENV is "development" for
// `react-scripts start`.
const { env, sources } = loadEnvFiles({ nodeEnv: process.env.NODE_ENV || "development" });
const apiUrl = (env.REACT_APP_API_URL || "").trim();

console.log(`[panel] dev server port ${port} (${portSource})`);
if (!apiUrl) {
  console.warn(
    "[panel] REACT_APP_API_URL is not set — the app will refuse to talk to any API.\n" +
      "[panel] Copy .env.example to .env.local and set it, then restart. (Starting anyway.)",
  );
} else {
  const from = sources.REACT_APP_API_URL === "process" ? "process environment" : sources.REACT_APP_API_URL;
  // Prints only the origin of the value, never the value.
  console.log(`[panel] API origin configured (from ${from})`);
}

let startScript;
try {
  startScript = require.resolve("react-scripts/scripts/start.js");
} catch {
  console.error("[panel] react-scripts is not installed — run `npm ci` first.");
  process.exit(1);
}

const child = spawn(process.execPath, [startScript], {
  stdio: "inherit",
  env: { ...process.env, PORT: port },
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    child.kill(signal);
  });
}

child.on("error", (error) => {
  console.error(`[panel] could not start the dev server: ${error.message}`);
  process.exit(1);
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 0);
});
