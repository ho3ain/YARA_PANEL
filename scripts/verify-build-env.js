/**
 * OPS-122.2 — The panel production build FAILS CLOSED.
 *
 * `npm run build` must not produce a deployable bundle unless the API origin
 * was configured, and must never fall back to a development endpoint. A bundle
 * built without `VITE_API_URL` throws in the browser (src/api/client.js),
 * which is already fail-closed at runtime — but by then the artifact shipped.
 * This gate stops the build itself.
 *
 * Also rejected: localhost/127.0.0.1 origins, which are the "silent fallback"
 * the roadmap forbids. A deliberate local production-like build can set
 * ALLOW_LOCAL_API_URL=true to pass this gate explicitly.
 *
 * The error names the missing variable and never echoes any secret — there
 * are no secrets in panel env by design.
 *
 * The gate runs BEFORE Vite. It resolves the value through ./env-files.js,
 * which mirrors the Vite mode-file order and precedence, so the gate checks
 * the value the bundle will really be compiled with. `VITE_API_URL` is
 * canonical; the former CRA name `REACT_APP_API_URL` remains an accepted
 * migration alias so existing deployment environments keep working.
 */
const { envFileOrder, loadEnvFiles, resolveApiUrl } = require("./env-files");

// Vite's production build mode is the default for `vite build`; retain the
// gate's established NODE_ENV-based file selection when a caller sets it.
const nodeEnv = process.env.NODE_ENV || "production";
const { env, sources } = loadEnvFiles({ nodeEnv });
const apiUrl = resolveApiUrl(env, sources);

if (!apiUrl.value) {
  console.error("Missing required environment variable(s): VITE_API_URL");
  console.error("Refusing to build the Operations Panel without a real API origin.");
  console.error("Copy .env.example to .env.local and set VITE_API_URL.");
  console.error(`(looked in: process env, then ${envFileOrder(nodeEnv).join(", ")})`);
  process.exit(1);
}

const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(apiUrl.value);
if (isLocal && env.ALLOW_LOCAL_API_URL !== "true") {
  console.error(`${apiUrl.key} points at localhost/127.0.0.1 — a production bundle must not.`);
  console.error("Set a real API origin, or set ALLOW_LOCAL_API_URL=true for an explicit local build.");
  process.exit(1);
}

// Reports only WHERE the value came from (a file name), never the value itself.
const origin = apiUrl.source === "process" ? "process environment" : apiUrl.source;
console.log(`${apiUrl.key} is set (from ${origin}) — building against the configured origin.`);
