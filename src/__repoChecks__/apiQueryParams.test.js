/**
 * REPO CHECK — the API layer's query/path parameter invariant.
 *
 * `src/api/http.js` `request(endpoint, options)` has two DIFFERENT places for
 * parameters and they are not interchangeable:
 *
 *   options.params → substituted into the endpoint path's `{placeholder}`
 *                    segments by buildPath(). Keys that match no placeholder are
 *                    DISCARDED SILENTLY — no warning, no error, no query string.
 *   options.query  → becomes the axios query string.
 *
 * Nine admin endpoints were called with `{ params }` although their paths have
 * no placeholders, so every filter, search term and page number vanished before
 * the request left the browser; GET /admin/analytics/summary consequently lost
 * its REQUIRED `workspace` and the server answered 400
 * ANALYTICS.WORKSPACE_NOT_ALLOWED (the Admin Analytics page could never render a
 * number, and the audit CSV export silently exported an unfiltered set).
 *
 * This check reads every `request(...)` call site in src/api and fails when a
 * value could be dropped that way, so the defect cannot come back quietly. It is
 * static on purpose: it also catches endpoints nobody has clicked yet.
 */
import fs from "fs";
import path from "path";

import { ENDPOINTS } from "../api/endpoints";

const API_DIR = path.resolve(__dirname, "../api");

function resolveEndpoint(dotted) {
  let node = ENDPOINTS;
  for (const part of dotted.split(".")) {
    if (!node || typeof node !== "object") return null;
    node = node[part];
  }
  return node && typeof node.path === "string" ? node : null;
}

/** Text of the balanced (…) or {…} block starting at `from`. */
function balanced(source, from, open, close) {
  let depth = 0;
  for (let i = from; i < source.length; i += 1) {
    if (source[i] === open) depth += 1;
    else if (source[i] === close) {
      depth -= 1;
      if (depth === 0) return source.slice(from, i + 1);
    }
  }
  return source.slice(from);
}

/** Top-level keys of an object literal: `key:` pairs and shorthand `key`. */
function literalKeys(objectText) {
  const inner = objectText.slice(1, -1);
  const keys = [];
  let depth = 0;
  let current = "";
  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];
    if ("{[(".includes(ch)) depth += 1;
    if ("}])".includes(ch)) depth -= 1;
    if (depth === 0 && (ch === "," || i === inner.length - 1)) {
      const entry = (i === inner.length - 1 ? current + ch : current).trim();
      const pair = entry.match(/^(\w+)\s*:/);
      const shorthand = entry.match(/^(\w+)$/);
      if (pair) keys.push(pair[1]);
      else if (shorthand) keys.push(shorthand[1]);
      current = "";
      continue;
    }
    current += ch;
  }
  return keys;
}

function scanFile(file) {
  const source = fs.readFileSync(path.join(API_DIR, file), "utf8");
  const callSites = [];
  const re = /\brequest\(/g;
  let match;
  while ((match = re.exec(source))) {
    const openParen = source.indexOf("(", match.index);
    const call = balanced(source, openParen, "(", ")");
    const endpoints = [...call.matchAll(/ENDPOINTS\.([A-Za-z0-9_.]+)/g)].map((m) => m[1]);
    if (!endpoints.length) continue;

    const optionsStart = call.indexOf("{");
    const options = optionsStart === -1 ? "" : balanced(call, optionsStart, "{", "}");
    const carriesParams = /(^|[{\s,])params(\s*:|\s*[,}])/.test(options);
    const carriesQuery = /(^|[{\s,])query(\s*:|\s*[,}])/.test(options);
    const paramsLiteral = options.match(/(^|[{\s,])params\s*:\s*\{/);
    const paramsKeys = paramsLiteral
      ? literalKeys(balanced(options, options.indexOf("{", paramsLiteral.index), "{", "}"))
      : null;

    callSites.push({
      file,
      line: source.slice(0, match.index).split("\n").length,
      endpoints,
      carriesParams,
      carriesQuery,
      paramsKeys,
      paramsIsVariable: carriesParams && paramsKeys === null,
    });
  }
  return callSites;
}

const files = fs
  .readdirSync(API_DIR)
  .filter((f) => f.endsWith(".js") && !f.includes("test") && f !== "endpoints.js");
const callSites = files.flatMap(scanFile);

describe("API layer: path params vs query params (no silently dropped values)", () => {
  it("scans the whole API layer (guard is actually running)", () => {
    expect(files.length).toBeGreaterThanOrEqual(10);
    expect(callSites.length).toBeGreaterThanOrEqual(80);
  });

  it("every ENDPOINTS reference in a request() call resolves in the registry", () => {
    const offenders = callSites
      .flatMap((c) => c.endpoints.map((e) => ({ ...c, dotted: e })))
      .filter((c) => !resolveEndpoint(c.dotted))
      .map((c) => `${c.file}:${c.line} → ENDPOINTS.${c.dotted} is not in the registry`);
    expect(offenders).toEqual([]);
  });

  it("every ENDPOINTS reference ANYWHERE in src resolves in the registry", () => {
    // The Admin Notifications page was dead because one call site wrote
    // `ENDPOINTS.notificationChannelStatus` while the entry lives in the
    // `contentAdmin` group: `endpoint` was undefined, buildPath() threw inside
    // the queryFn, and the page could only ever show its error alert. Its unit
    // test mocks the whole api module, so nothing caught it. This walks every
    // non-test source file, whatever the reference is used for.
    const srcDir = path.resolve(__dirname, "..");
    const walk = (dir) =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          return entry.name === "node_modules" || entry.name === "__repoChecks__" ? [] : walk(full);
        }
        return /\.(js|jsx)$/.test(entry.name) && !entry.name.includes("test") ? [full] : [];
      });

    const offenders = [];
    let scanned = 0;
    for (const file of walk(srcDir)) {
      const source = fs.readFileSync(file, "utf8");
      for (const m of source.matchAll(/ENDPOINTS\.([A-Za-z0-9_.]+)/g)) {
        scanned += 1;
        if (!resolveEndpoint(m[1])) {
          offenders.push(
            `${path.relative(srcDir, file)}:${source.slice(0, m.index).split("\n").length} → ` +
              `ENDPOINTS.${m[1]} does not exist in the registry`,
          );
        }
      }
    }
    expect(scanned).toBeGreaterThan(50);
    expect(offenders).toEqual([]);
  });

  it("no call site passes `params` to an endpoint whose path has no {placeholder}", () => {
    const offenders = [];
    for (const site of callSites) {
      if (!site.carriesParams) continue;
      for (const dotted of site.endpoints) {
        const endpoint = resolveEndpoint(dotted);
        if (!endpoint) continue;
        const placeholders = [...endpoint.path.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
        if (placeholders.length === 0 && !site.carriesQuery) {
          offenders.push(
            `${site.file}:${site.line} → ${endpoint.method} ${endpoint.path}: ` +
              `\`params\` can only fill {placeholder} segments, so these values never reach the wire. ` +
              `Pass them as \`query\` (OpenAPI declares them \`in: query\`).`,
          );
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("every literal `params` key matches a {placeholder} of the endpoint path", () => {
    const offenders = [];
    for (const site of callSites) {
      if (!site.paramsKeys) continue;
      for (const dotted of site.endpoints) {
        const endpoint = resolveEndpoint(dotted);
        if (!endpoint) continue;
        const placeholders = [...endpoint.path.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
        const dropped = site.paramsKeys.filter((k) => !placeholders.includes(k));
        if (dropped.length && !site.carriesQuery) {
          offenders.push(
            `${site.file}:${site.line} → ${endpoint.method} ${endpoint.path}: ` +
              `params key(s) [${dropped.join(", ")}] match no placeholder and would be discarded.`,
          );
        }
        const unfilled = placeholders.filter((p) => !site.paramsKeys.includes(p));
        if (unfilled.length) {
          offenders.push(
            `${site.file}:${site.line} → ${endpoint.method} ${endpoint.path}: ` +
              `placeholder(s) [${unfilled.join(", ")}] are never substituted — the URL would keep "{…}".`,
          );
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("the nine admin endpoints that lost their filters are back on `query`", () => {
    const adminPaths = [
      "/admin/overview",
      "/admin/analytics/summary",
      "/admin/users",
      "/admin/audit",
      "/admin/audit/export",
      "/admin/organizations",
      "/admin/pharmacies",
      "/admin/doctors",
      "/admin/verifications",
    ];
    const seen = new Set();
    for (const site of callSites) {
      for (const dotted of site.endpoints) {
        const endpoint = resolveEndpoint(dotted);
        if (!endpoint || !adminPaths.includes(endpoint.path)) continue;
        // SUPER-ADMIN FOUNDATION: this guard protects QUERY FILTERS, which only
        // exist on READS. POST /admin/users (staff provisioning) shares the
        // list path but legitimately travels as a body. /admin/audit/export is
        // a POST yet IS a read (it downloads filtered rows), so it stays under
        // the guard — the original regression protection remains fully intact.
        const isRead =
          endpoint.method === "GET" || endpoint.path === "/admin/audit/export";
        if (!isRead) continue;
        if (!site.carriesQuery) {
          throw new Error(
            `${site.file}:${site.line} → ${endpoint.method} ${endpoint.path} is not sending \`query\`; ` +
              `its filters would be dropped again.`,
          );
        }
        seen.add(endpoint.path);
      }
    }
    expect([...seen].sort()).toEqual([...adminPaths].sort());
  });
});
