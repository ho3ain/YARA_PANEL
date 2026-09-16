/**
 * OPS-122.2 — The panel production build FAILS CLOSED.
 *
 * `npm run build` must not produce a deployable bundle unless the API origin
 * was configured, and must never fall back to a development endpoint. A bundle
 * built without REACT_APP_API_URL throws in the browser (src/api/client.js),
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
 * FIX (this revision): the gate runs BEFORE react-scripts, so it used to read
 * only the shell environment while its own error message told the user to put
 * the variable in `.env.local` — a flow that could never pass. It now resolves
 * the value through ./env-files.js, which mirrors CRA's file order and
 * precedence, so the gate checks the value the bundle will really be compiled
 * with. The refusals below are unchanged; nothing was relaxed.
 */
const { envFileOrder, loadEnvFiles } = require("./env-files");

const REQUIRED = ["REACT_APP_API_URL"];

// react-scripts sets NODE_ENV=production only after this gate has run, so the
// gate resolves the same default the build itself will use.
const nodeEnv = process.env.NODE_ENV || "production";
const { env, sources } = loadEnvFiles({ nodeEnv });

const missing = REQUIRED.filter((name) => !env[name] || !env[name].trim());

if (missing.length > 0) {
  console.error(`Missing required environment variable(s): ${missing.join(", ")}`);
  console.error("Refusing to build the Operations Panel without a real API origin.");
  console.error("Copy .env.example to .env.local and set REACT_APP_API_URL.");
  console.error(`(looked in: process env, then ${envFileOrder(nodeEnv).join(", ")})`);
  process.exit(1);
}

const apiurl = env.REACT_APP_API_URL.trim();
const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(apiurl);
if (isLocal && env.ALLOW_LOCAL_API_URL !== "true") {
  console.error("REACT_APP_API_URL points at localhost/127.0.0.1 — a production bundle must not.");
  console.error("Set a real API origin, or set ALLOW_LOCAL_API_URL=true for an explicit local build.");
  process.exit(1);
}

// Reports only WHERE the value came from (a file name), never the value itself.
const origin = sources.REACT_APP_API_URL === "process" ? "process environment" : sources.REACT_APP_API_URL;
console.log(`REACT_APP_API_URL is set (from ${origin}) — building against the configured origin.`);
