/**
 * API CONTRACT TEST (OPS-022): every endpoint the panel declares must exist
 * in the committed OpenAPI snapshot with the SAME method, and every consumed
 * HTTP call in src must go through the registry (no undeclared/raw paths).
 *
 * The snapshot (openapi/openapi-v1.yaml) is the same file the backend gates
 * with `openapi:check` — refresh it from the backend repo when the contract
 * changes. Drift fails here, not in production.
 */
import fs from "fs";
import path from "path";

import { ENDPOINTS } from "../endpoints";

const yaml = require("js-yaml");

const SNAPSHOT_PATH = path.resolve(__dirname, "../../../openapi/openapi-v1.yaml");

function loadSpecPaths() {
  const spec = yaml.load(fs.readFileSync(SNAPSHOT_PATH, "utf8"));
  const paths = new Map(); // "/x/{y}" → Set(methods)

  for (const [p, methods] of Object.entries(spec.paths ?? {})) {
    const http = new Set(
      Object.keys(methods).filter((m) =>
        ["get", "post", "patch", "put", "delete"].includes(m),
      ),
    );
    paths.set(p, http);
  }
  return paths;
}

/** OpenAPI `{param}` and CRA/template literals both use braces — compare as-is. */
describe("OpenAPI contract parity (panel ↔ backend spec)", () => {
  const specPaths = loadSpecPaths();

  it("the snapshot exists and parses (contract source present)", () => {
    expect(specPaths.size).toBeGreaterThan(50);
  });

  it("every declared endpoint exists in the spec with the same method", () => {
    const offenders = [];

    for (const [domain, endpoints] of Object.entries(ENDPOINTS)) {
      for (const [name, endpoint] of Object.entries(endpoints)) {
        const specMethods = specPaths.get(endpoint.path);
        if (!specMethods) {
          offenders.push(`${domain}.${name}: path ${endpoint.path} NOT in OpenAPI`);
          continue;
        }
        if (!specMethods.has(endpoint.method.toLowerCase())) {
          offenders.push(
            `${domain}.${name}: ${endpoint.method} ${endpoint.path} — spec has [${[
              ...specMethods,
            ].join(", ")}]`,
          );
        }
      }
    }

    expect(offenders).toEqual([]);
  });

  it("path parameter names match the spec's placeholders", () => {
    const offenders = [];
    const specRaw = fs.readFileSync(SNAPSHOT_PATH, "utf8");

    for (const endpoints of Object.values(ENDPOINTS)) {
      for (const [name, endpoint] of Object.entries(endpoints)) {
        const declared = [...endpoint.path.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
        for (const param of declared) {
          // The spec path with the same literal prefix must contain the param.
          const prefix = endpoint.path.split("{")[0];
          const specLine = specRaw
            .split("\n")
            .find((l) => l.trim().startsWith(`/${prefix.replace(/^\//, "")}`) && l.includes(`{${param}}`));
          if (!specLine) {
            offenders.push(`${name}: {${param}} not found in spec near ${prefix}`);
          }
        }
      }
    }

    expect(offenders).toEqual([]);
  });
});

describe("no undeclared HTTP calls bypass the registry", () => {
  const SRC = path.resolve(__dirname, "../..");

  function walk(dir, files = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === "__tests__") continue;
        walk(full, files);
      } else if (/\.(js|jsx)$/.test(entry.name) && !/\.test\./.test(entry.name)) {
        files.push(full);
      }
    }
    return files;
  }

  it("api calls reference ENDPOINTS (no raw string URLs outside client/endpoints)", () => {
    const offenders = [];

    for (const file of walk(SRC)) {
      const base = path.basename(file);
      if (base === "client.js" || base === "endpoints.js" || base === "http.js") continue;

      const content = fs.readFileSync(file, "utf8");
      // api.<verb>("/literal") or request(<endpoint NOT from registry>) — raw
      // string URL usage outside the registry is the thing we forbid.
      const raw = content.match(/\bapi\s*\.\s*(get|post|patch|put|delete)\s*\(\s*["'`]/g);
      if (raw) {
        offenders.push(`${path.relative(SRC, file)}: ${raw.length} raw api.*("...") call(s)`);
      }
    }

    expect(offenders).toEqual([]);
  });
});
