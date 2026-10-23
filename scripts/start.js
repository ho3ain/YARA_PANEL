/**
 * Development server launcher — the panel runs on port **3001**.
 *
 * WHY A SCRIPT AND NOT `PORT=3001 vite`
 * An inline `PORT=...` prefix is POSIX-shell syntax: it silently does nothing
 * in `cmd.exe` on Windows, where the panel would come up on Vite's default
 * port instead of the panel's established 3001. Setting the variable in node
 * before spawning works identically on every platform and adds no dependency
 * (no cross-env).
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
 *   - Vite is spawned with the resolved binary path (no shell, no npx), with
 *     stdio inherited and its exit code / signals propagated, so Ctrl-C and
 *     CI failures behave exactly as before;
 *   - if no API URL can be discovered, a single honest warning is printed and
 *     the server STILL STARTS: the runtime gate lives in src/api/client.js,
 *     which throws in the browser with a Persian message. This script changes
 *     no existing behaviour — it only makes the cause visible before you open
 *     the browser.
 */
const { spawn } = require("child_process");
const path = require("path");

const { loadEnvFiles, resolveApiUrl } = require("./env-files");

const DEFAULT_PORT = "3001";

const port = (process.env.PORT || "").trim() || DEFAULT_PORT;
const portSource = (process.env.PORT || "").trim() ? "PORT from the environment" : "default";

// Vite exposes the configured API URL at compile time, so resolve the same
// files here only to warn early. NODE_ENV is "development" for `vite`.
const { env, sources } = loadEnvFiles({ nodeEnv: process.env.NODE_ENV || "development" });
const apiUrl = resolveApiUrl(env, sources);

console.log(`[panel] dev server port ${port} (${portSource})`);
if (!apiUrl.value) {
  console.warn(
    "[panel] VITE_API_URL is not set — the app will refuse to talk to any API.\n" +
      "[panel] Copy .env.example to .env.local and set it, then restart. (Starting anyway.)",
  );
} else {
  const from = apiUrl.source === "process" ? "process environment" : apiUrl.source;
  // Prints only the origin of the value, never the value.
  console.log(`[panel] API origin configured via ${apiUrl.key} (from ${from})`);
}

let viteEntry;
try {
  // Vite's package exports intentionally do not export ./bin/vite.js, so
  // resolve its manifest (an exported path) and use the declared bin entry.
  const vitePackageJson = require.resolve("vite/package.json");
  const viteBin = require(vitePackageJson).bin?.vite;
  if (!viteBin) throw new Error("Vite package does not declare a vite bin");
  viteEntry = path.join(path.dirname(vitePackageJson), viteBin);
} catch {
  console.error("[panel] Vite is not installed — run `npm ci` first.");
  process.exit(1);
}

const child = spawn(process.execPath, [viteEntry], {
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
