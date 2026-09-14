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
 */
const REQUIRED = ['REACT_APP_API_URL'];

const missing = REQUIRED.filter((name) => !process.env[name] || !process.env[name].trim());

if (missing.length > 0) {
  console.error(`Missing required environment variable(s): ${missing.join(', ')}`);
  console.error('Refusing to build the Operations Panel without a real API origin.');
  console.error('Copy .env.example to .env.local and set REACT_APP_API_URL.');
  process.exit(1);
}

const apiurl = process.env.REACT_APP_API_URL.trim();
const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(apiurl);
if (isLocal && process.env.ALLOW_LOCAL_API_URL !== 'true') {
  console.error('REACT_APP_API_URL points at localhost/127.0.0.1 — a production bundle must not.');
  console.error('Set a real API origin, or set ALLOW_LOCAL_API_URL=true for an explicit local build.');
  process.exit(1);
}

console.log(`REACT_APP_API_URL is set — building against the configured origin.`);
