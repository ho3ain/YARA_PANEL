const fs = require('fs');
const path = require('path');

/**
 * Structural guard for the failure mode that actually broke this panel's build.
 *
 * `src/router/index.jsx` used to import nine admin pages from a lowercase
 * `../pages/admin/...` tree that git tracked alongside the canonical
 * `../pages/Admin/...` tree (see `pathCasing.test.js`, RV-B017). On a
 * case-insensitive checkout the two spellings collapse into one directory and a
 * fresh clone can be left with files missing, which surfaces as nine
 * "Module not found" errors for exactly those imports.
 *
 * That duplicate tree is gone, but the class of bug is not: any relative import
 * whose spelling does not match the file on disk (case included) is a build
 * failure on some machine and a silent pass on another, and any sidebar path or
 * `navigate()` target without a matching `<Route>` is a dead link the user finds
 * by clicking. These tests pin both invariants for the WHOLE repo, not only for
 * the admin pages, so the next occurrence fails in CI instead of on someone's
 * laptop.
 *
 * Everything here reads the real files — no snapshots, no fixtures.
 */

const repoRoot = path.resolve(__dirname, '..', '..');

/** Extensions tried, in the order a webpack/CRA resolver would try them. */
const RESOLVE_EXTENSIONS = ['', '.js', '.jsx', '.ts', '.tsx', '.json'];
const INDEX_CANDIDATES = ['/index.js', '/index.jsx', '/index.ts', '/index.tsx'];

const walkSourceFiles = (dir, acc = []) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'build' || entry.name.startsWith('.')) continue;
      walkSourceFiles(full, acc);
    } else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
};

const isFile = (candidate) => {
  try {
    return fs.statSync(candidate).isFile();
  } catch {
    return false;
  }
};

/** Resolve a relative specifier the way the bundler does, or return null. */
const resolveRelative = (fromFile, specifier) => {
  const base = path.resolve(path.dirname(fromFile), specifier);
  for (const ext of RESOLVE_EXTENSIONS) {
    if (isFile(base + ext)) return base + ext;
  }
  for (const index of INDEX_CANDIDATES) {
    if (isFile(base + index)) return base + index;
  }
  return null;
};

/**
 * True only when every path segment exists with EXACTLY this casing. A
 * case-insensitive filesystem would happily resolve a mismatched spelling, so
 * the check is done segment-by-segment against the real directory listing.
 */
const hasExactCasing = (absolutePath) => {
  const relative = path.relative(repoRoot, absolutePath);
  if (relative.startsWith('..')) return true; // outside the repo: not ours to judge
  let current = repoRoot;
  for (const segment of relative.split(path.sep)) {
    const entries = fs.readdirSync(current);
    if (!entries.includes(segment)) return false;
    current = path.join(current, segment);
  }
  return true;
};

const IMPORT_SPECIFIER = /(?:\bfrom\s+|\brequire\(\s*|\bimport\(\s*)["']([^"']+)["']/g;

describe('repository import and route invariants', () => {
  const sourceDirs = ['src', 'browser', 'scripts'].filter((dir) => fs.existsSync(path.join(repoRoot, dir)));
  const sourceFiles = sourceDirs.flatMap((dir) => walkSourceFiles(path.join(repoRoot, dir)));

  const unresolved = [];
  const caseMismatches = [];
  let relativeImports = 0;

  for (const file of sourceFiles) {
    const text = fs.readFileSync(file, 'utf8');
    for (const match of text.matchAll(IMPORT_SPECIFIER)) {
      const specifier = match[1];
      if (!specifier.startsWith('.')) continue; // bare package specifier — npm's job
      relativeImports += 1;
      const resolved = resolveRelative(file, specifier);
      const label = `${path.relative(repoRoot, file)} -> ${specifier}`;
      if (!resolved) {
        unresolved.push(label);
        continue;
      }
      if (!hasExactCasing(resolved)) caseMismatches.push(label);
    }
  }

  const routerSource = fs.readFileSync(path.join(repoRoot, 'src/router/index.jsx'), 'utf8');
  const sidebarSource = fs.readFileSync(path.join(repoRoot, 'src/components/layout/Sidebar.jsx'), 'utf8');

  const declaredRoutes = [...routerSource.matchAll(/path="([^"]+)"/g)].map((m) => m[1]);
  const routeMatchers = declaredRoutes.map(
    (route) => new RegExp(`^${route.replace(/:[^/]+/g, '[^/]+').replace(/\*/g, '.*')}$`),
  );

  // Normalise a concrete path to the shape a route pattern would declare.
  const toPattern = (value) => value.replace(/\/:[^/]+/g, '/*').replace(/\/$/, '') || '/';
  const declaredPatterns = new Set(declaredRoutes.map(toPattern));

  const sidebarPaths = [...sidebarSource.matchAll(/path:\s*"([^"]+)"/g)].map((m) => m[1]);
  const sidebarWithoutRoute = sidebarPaths.filter((p) => !declaredPatterns.has(toPattern(p)));

  const navigationTargets = new Set();
  for (const file of sourceFiles) {
    const text = fs.readFileSync(file, 'utf8');
    for (const match of text.matchAll(/navigate\(\s*[`"']([^`"')]+)[`"']/g)) navigationTargets.add(match[1]);
    for (const match of text.matchAll(/<Navigate\s+to=[`"']([^`"']+)[`"']/g)) navigationTargets.add(match[1]);
    for (const match of text.matchAll(/\sto=[`"'](\/[^`"']+)[`"']/g)) navigationTargets.add(match[1]);
  }
  // Template literals with interpolation and non-path targets are not assertions
  // about the route table, so they are excluded rather than guessed at.
  const deadNavigationTargets = [...navigationTargets].filter(
    (target) => target.startsWith('/') && !target.includes('${') && !routeMatchers.some((re) => re.test(target)),
  );

  // Components referenced by a route must exist in the router's own scope:
  // default imports, named imports, or local declarations.
  const knownIdentifiers = new Set([
    ...[...routerSource.matchAll(/import\s+([A-Za-z_$][\w$]*)\s+from/g)].map((m) => m[1]),
    ...[...routerSource.matchAll(/import\s*\{([^}]+)\}\s*from/g)].flatMap((m) =>
      m[1].split(',').map((part) => part.trim().split(/\s+as\s+/).pop().trim()),
    ),
    ...[...routerSource.matchAll(/function\s+([A-Z][\w$]*)\s*\(/g)].map((m) => m[1]),
    ...[...routerSource.matchAll(/const\s+([A-Z][\w$]*)\s*=/g)].map((m) => m[1]),
  ]);
  const jsxComponents = [...routerSource.matchAll(/<([A-Z][\w$]*)[\s/>]/g)].map((m) => m[1]);
  const undefinedComponents = [...new Set(jsxComponents)].filter((name) => !knownIdentifiers.has(name));

  it('resolves every relative import in src, browser and scripts', () => {
    // Guard against a vacuous pass: the sweep must have found imports to check.
    expect(relativeImports).toBeGreaterThan(100);
    expect(unresolved).toEqual([]);
  });

  it('spells every resolved import path with the exact on-disk casing', () => {
    expect(caseMismatches).toEqual([]);
  });

  it('imports the nine admin pages from the canonical pages/Admin tree', () => {
    const adminImports = [...routerSource.matchAll(/from\s+"([^"]*pages\/[Aa]dmin[^"]*)"/g)].map((m) => m[1]);
    expect(adminImports.length).toBeGreaterThanOrEqual(15);
    expect(adminImports.every((specifier) => specifier.includes('/pages/Admin/'))).toBe(true);
    expect(adminImports.every((specifier) => resolveRelative(path.join(repoRoot, 'src/router/index.jsx'), specifier))).toBe(true);
  });

  it('gives every sidebar entry a matching route', () => {
    expect(sidebarPaths.length).toBeGreaterThan(20);
    expect(sidebarWithoutRoute).toEqual([]);
  });

  it('has no hard-coded navigation target that matches no route', () => {
    expect(navigationTargets.size).toBeGreaterThan(10);
    expect(deadNavigationTargets).toEqual([]);
  });

  it('renders no route element from an undefined component', () => {
    expect(jsxComponents.length).toBeGreaterThan(30);
    expect(undefinedComponents).toEqual([]);
  });
});
