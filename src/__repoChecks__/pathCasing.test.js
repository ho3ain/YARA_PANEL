const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

/**
 * RELEASE-VERIFICATION FIX-7 (RV-B017, P2) regression guard.
 *
 * The repository tracked 16 files twice, under `src/pages/Admin/...` and
 * `src/pages/admin/...`, with byte-identical content, and `src/router/index.jsx`
 * imported some of them from each spelling. That works on a case-sensitive
 * filesystem (Linux) and is broken on a case-insensitive one (the default on
 * macOS and Windows), where both paths denote one directory: git reports
 * phantom modifications, a fresh checkout can leave files missing or stale, and
 * which copy a build resolves is an artefact of checkout order.
 *
 * The duplicates were removed, the router was repointed at the canonical
 * `src/pages/Admin/`, and these tests keep the invariant:
 *   1. no two tracked paths may differ only by letter case;
 *   2. no source file may import from the removed lowercase `pages/admin/`;
 *   3. every `pages/Admin*` import in the router must resolve to a real file.
 *
 * Check (1) reads the git index because that is authoritative and survives on a
 * case-insensitive working tree, where the collision is invisible on disk. A
 * filesystem scan is used as a fallback so the guard still asserts something
 * real in an environment without git, rather than silently passing.
 */

const repoRoot = path.resolve(__dirname, '..', '..');

const listTrackedFiles = () => {
  try {
    return execFileSync('git', ['ls-files', '-z'], {
      cwd: repoRoot,
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    })
      .split('\0')
      .filter(Boolean);
  } catch {
    return null;
  }
};

const walkSourceFiles = (dir, acc = []) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
      walkSourceFiles(full, acc);
    } else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
};

describe('repository path casing invariants (RV-B017)', () => {
  // Resolved once, unconditionally, so the assertions below are not nested
  // inside a branch (jest/no-conditional-expect). The git index is preferred
  // because it is authoritative and still reveals a collision on a
  // case-insensitive working tree; the filesystem is the fallback so the guard
  // still asserts something real without git rather than passing vacuously.
  const trackedFiles = listTrackedFiles() ?? walkSourceFiles(path.join(repoRoot, 'src')).map((f) => path.relative(repoRoot, f));

  const lowerCased = new Map();
  const collisions = [];
  for (const file of trackedFiles) {
    const key = file.toLowerCase();
    if (lowerCased.has(key)) collisions.push([lowerCased.get(key), file]);
    else lowerCased.set(key, file);
  }

  it('inspected a populated file list', () => {
    // Guards against the collision check running over an empty input.
    expect(trackedFiles.length).toBeGreaterThan(50);
  });

  it('tracks no two paths that differ only by letter case', () => {
    expect(collisions).toEqual([]);
  });

  it('has exactly one admin pages directory, the canonical capitalized one', () => {
    const pagesDir = path.join(repoRoot, 'src', 'pages');
    const adminEntries = fs
      .readdirSync(pagesDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && entry.name.toLowerCase() === 'admin')
      .map((entry) => entry.name);

    expect(adminEntries).toEqual(['Admin']);
  });

  it('imports nothing from the removed lowercase pages/admin path', () => {
    const offenders = [];
    for (const file of walkSourceFiles(path.join(repoRoot, 'src'))) {
      const text = fs.readFileSync(file, 'utf8');
      // Match module specifiers only, so prose in comments cannot trigger it.
      const matches = text.match(/(?:from|import)\s*\(?\s*["'][^"']*pages\/admin\//g);
      if (matches) offenders.push(path.relative(repoRoot, file));
    }
    expect(offenders).toEqual([]);
  });

  it('resolves every router pages/Admin import to a real file on disk', () => {
    const router = path.join(repoRoot, 'src', 'router', 'index.jsx');
    const text = fs.readFileSync(router, 'utf8');
    const specifiers = [...text.matchAll(/from\s+"(\.\.\/pages\/Admin\/[^"]+)"/g)].map(
      (m) => m[1],
    );

    // The router must still be wiring the admin surface.
    expect(specifiers.length).toBeGreaterThanOrEqual(14);

    const unresolved = specifiers.filter((specifier) => {
      const base = path.resolve(path.dirname(router), specifier);
      return !['', '.jsx', '.js', '/index.jsx', '/index.js'].some((ext) =>
        fs.existsSync(base + ext),
      );
    });

    expect(unresolved).toEqual([]);
  });
});
