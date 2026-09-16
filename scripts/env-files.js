/**
 * Minimal `.env*` file loader for the panel's own node scripts.
 *
 * WHY THIS EXISTS
 * `npm run build` is `node scripts/verify-build-env.js && react-scripts build`.
 * The gate runs BEFORE react-scripts, so it never saw the `.env*` files that
 * CRA itself loads — which meant the documented flow ("copy .env.example to
 * .env.local and set REACT_APP_API_URL") could never pass the gate: the gate
 * refused the build and then told the user to do the very thing that did not
 * help. The variable had to be exported in the shell, which no document said.
 *
 * Rather than weakening the gate, this file teaches it to read exactly what
 * CRA will read a moment later, with the same precedence, so the gate checks
 * the value the bundle will actually be compiled with.
 *
 * PRECEDENCE (identical to react-scripts/config/env.js)
 *   1. the real process environment always wins (dotenv never overrides it);
 *   2. `.env.<NODE_ENV>.local`
 *   3. `.env.local`            (skipped when NODE_ENV === "test", as CRA does)
 *   4. `.env.<NODE_ENV>`
 *   5. `.env`
 *   The first file that defines a key wins, because dotenv does not overwrite
 *   a key that is already set.
 *
 * Deliberately NOT done here:
 *   - no dependency on `dotenv`/`dotenv-expand` (they are only transitive deps
 *     of react-scripts; relying on them undeclared would be fragile);
 *   - no multiline values, no `export`-less oddities beyond the common forms;
 *   - nothing is ever printed: values may be origins or tokens, so callers get
 *     the merged object and decide what is safe to log.
 */
const fs = require("fs");
const path = require("path");

/** File order CRA uses, highest priority first. */
function envFileOrder(nodeEnv) {
  const files = [`.env.${nodeEnv}.local`, ".env.local", `.env.${nodeEnv}`, ".env"];
  // CRA skips .env.local for the test environment so tests stay hermetic.
  return nodeEnv === "test" ? files.filter((f) => f !== ".env.local") : files;
}

/**
 * Parse the subset of dotenv syntax this project can legitimately contain:
 * `KEY=VALUE`, optional `export ` prefix, `#` comments, single/double quotes,
 * and escaped `\n` inside double quotes.
 */
function parseEnvFile(text) {
  const out = {};
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const withoutExport = line.startsWith("export ") ? line.slice(7).trim() : line;
    const eq = withoutExport.indexOf("=");
    if (eq <= 0) continue;

    const key = withoutExport.slice(0, eq).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;

    let value = withoutExport.slice(eq + 1).trim();

    // Strip an end-of-line comment only when the value is not quoted.
    const quoted =
      (value.startsWith('"') && value.endsWith('"') && value.length > 1) ||
      (value.startsWith("'") && value.endsWith("'") && value.length > 1);
    if (quoted) {
      const inner = value.slice(1, -1);
      value = value.startsWith('"') ? inner.replace(/\\n/g, "\n") : inner;
    } else {
      const hash = value.indexOf(" #");
      if (hash >= 0) value = value.slice(0, hash).trim();
    }

    out[key] = value;
  }
  return out;
}

/** Expand `${VAR}` / `$VAR` against the merged environment, like dotenv-expand. */
function expandValue(value, lookup) {
  return value.replace(/\$\{([A-Za-z_][A-Za-z0-9_]*)\}|\$([A-Za-z_][A-Za-z0-9_]*)/g, (match, braced, bare) => {
    const name = braced || bare;
    const resolved = lookup(name);
    return resolved === undefined ? match : resolved;
  });
}

/**
 * Read the `.env*` files for `nodeEnv` from `cwd` and merge them under the
 * real environment.
 *
 * @returns {{ env: Record<string,string>, sources: Record<string,string> }}
 *   `env`     – merged values (process.env wins, then file order above).
 *   `sources` – for each key that came from a FILE, which file provided it.
 *               Keys already present in the real environment map to "process".
 */
function loadEnvFiles({ cwd = process.cwd(), nodeEnv = process.env.NODE_ENV || "production", env = process.env } = {}) {
  const merged = {};
  const sources = {};

  for (const file of envFileOrder(nodeEnv)) {
    const full = path.join(cwd, file);
    if (!fs.existsSync(full)) continue;

    let parsed;
    try {
      parsed = parseEnvFile(fs.readFileSync(full, "utf8"));
    } catch {
      // An unreadable env file must not silently look like "no configuration":
      // record it so the caller can say so instead of guessing.
      sources[`__unreadable_${file}`] = file;
      continue;
    }

    for (const [key, value] of Object.entries(parsed)) {
      if (key in merged) continue; // first file wins
      merged[key] = value;
      sources[key] = file;
    }
  }

  // The real environment overrides every file, exactly like dotenv behaves.
  // Every key it provides is attributed to "process" — including keys no file
  // mentioned, so a caller can always say where a value came from.
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) continue;
    merged[key] = value;
    sources[key] = "process";
  }

  const lookup = (name) => (name in merged ? merged[name] : undefined);
  for (const key of Object.keys(merged)) {
    if (typeof merged[key] === "string" && merged[key].includes("$")) {
      merged[key] = expandValue(merged[key], lookup);
    }
  }

  return { env: merged, sources };
}

module.exports = { envFileOrder, parseEnvFile, expandValue, loadEnvFiles };
