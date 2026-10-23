const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const {
  envFileOrder,
  parseEnvFile,
  expandValue,
  loadEnvFiles,
  resolveApiUrl,
} = require('../../scripts/env-files');

/**
 * OPS-122.2 build gate: it must keep failing closed, AND it must honour the
 * documented `.env.local` flow.
 *
 * The gate runs before Vite, so it originally saw only the shell environment
 * while its own error message told the user to put the API URL in
 * `.env.local` — a flow that could never pass. It now resolves the variable
 * through scripts/env-files.js, which mirrors Vite's file order and
 * precedence. `VITE_API_URL` is canonical and the former CRA name remains a
 * tested migration alias.
 *
 * These tests pin BOTH directions, because a gate that is fixed by being
 * relaxed is worse than a broken gate:
 *   - missing variable            → exit 1
 *   - localhost origin            → exit 1 (unless ALLOW_LOCAL_API_URL=true)
 *   - value only in .env.local    → exit 0 (the regression this fixed)
 *   - shell env beats .env.local  → exit 0, and the shell value is the one used
 *   - the origin value is never printed (only which file supplied it)
 *
 * Each case runs the real script in a throwaway directory, so nothing here
 * depends on the developer's own `.env*` files.
 */

const repoRoot = path.resolve(__dirname, '..', '..');
const GATE = path.join(repoRoot, 'scripts', 'verify-build-env.js');

// A value distinctive enough to prove it was (not) echoed.
const ORIGIN = 'https://gate-probe-9f3.example.com';

let workDir;

beforeAll(() => {
  workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'panel-build-gate-'));
});

afterAll(() => {
  fs.rmSync(workDir, { recursive: true, force: true });
});

beforeEach(() => {
  for (const file of fs.readdirSync(workDir)) fs.rmSync(path.join(workDir, file), { force: true });
});

/** Run the gate with an explicit environment; never inherits the developer's. */
const runGate = ({ env = {}, files = {}, nodeEnv = 'production' } = {}) => {
  for (const [name, contents] of Object.entries(files)) {
    fs.writeFileSync(path.join(workDir, name), contents, 'utf8');
  }
  const childEnv = {
    PATH: process.env.PATH,
    NODE_ENV: nodeEnv,
    ...env,
  };
  try {
    const stdout = execFileSync(process.execPath, [GATE], {
      cwd: workDir,
      env: childEnv,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { status: 0, stdout, stderr: '' };
  } catch (error) {
    return {
      status: error.status ?? 1,
      stdout: error.stdout ?? '',
      stderr: error.stderr ?? '',
    };
  }
};

describe('scripts/env-files.js — Vite-compatible precedence', () => {
  it('lists the files in Vite order and skips .env.local under NODE_ENV=test', () => {
    expect(envFileOrder('production')).toEqual([
      '.env.production.local',
      '.env.local',
      '.env.production',
      '.env',
    ]);
    expect(envFileOrder('test')).toEqual(['.env.test.local', '.env.test', '.env']);
  });

  it('parses comments, quotes, export prefixes and end-of-line comments', () => {
    expect(
      parseEnvFile(
        [
          '# a comment',
          '',
          'PLAIN=value',
          'export EXPORTED=exported-value',
          'QUOTED="two words"',
          "SINGLE='raw $value'",
          'NEWLINES="a\\nb"',
          'TRAILING=value # not part of the value',
          'no_equals_line',
          '=no_key',
        ].join('\n'),
      ),
    ).toEqual({
      PLAIN: 'value',
      EXPORTED: 'exported-value',
      QUOTED: 'two words',
      SINGLE: 'raw $value',
      NEWLINES: 'a\nb',
      TRAILING: 'value',
    });
  });

  it('expands a braced or bare variable reference against the merged environment', () => {
    // The `${...}` here is data under test, not a JS template placeholder —
    // expandValue must see the literal characters a .env file would contain.
    /* eslint-disable no-template-curly-in-string */
    expect(expandValue('${BASE}/api', () => 'https://x.test')).toBe('https://x.test/api');
    expect(expandValue('$BASE/api', () => undefined)).toBe('$BASE/api');
    /* eslint-enable no-template-curly-in-string */
  });

  it('lets the real environment win and the first file win over later ones', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'panel-env-order-'));
    try {
      fs.writeFileSync(path.join(dir, '.env'), 'A=from-env\nB=from-env\nC=from-env', 'utf8');
      fs.writeFileSync(path.join(dir, '.env.production'), 'A=from-env-production\nB=from-env-production', 'utf8');
      fs.writeFileSync(path.join(dir, '.env.local'), 'A=from-local', 'utf8');

      const { env, sources } = loadEnvFiles({
        cwd: dir,
        nodeEnv: 'production',
        env: { C: 'from-process' },
      });

      expect(env.A).toBe('from-local');
      expect(env.B).toBe('from-env-production');
      expect(env.C).toBe('from-process');
      expect(sources.A).toBe('.env.local');
      expect(sources.B).toBe('.env.production');
      expect(sources.C).toBe('process');
      // A key no file mentions is still attributed to the process environment,
      // so a caller can always report an origin instead of "undefined".
      expect(loadEnvFiles({ cwd: dir, nodeEnv: 'production', env: { ONLY_IN_SHELL: 'x' } }).sources.ONLY_IN_SHELL).toBe('process');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('prefers canonical VITE_API_URL and keeps REACT_APP_API_URL as the migration alias', () => {
    expect(
      resolveApiUrl(
        {
          VITE_API_URL: ' https://vite.example.com ',
          REACT_APP_API_URL: 'https://legacy.example.com',
        },
        { VITE_API_URL: '.env.local', REACT_APP_API_URL: 'process' },
      ),
    ).toEqual({
      key: 'VITE_API_URL',
      value: 'https://vite.example.com',
      source: '.env.local',
    });

    expect(
      resolveApiUrl(
        { REACT_APP_API_URL: 'https://legacy.example.com' },
        { REACT_APP_API_URL: 'process' },
      ),
    ).toEqual({
      key: 'REACT_APP_API_URL',
      value: 'https://legacy.example.com',
      source: 'process',
    });
  });
});

describe('the production build gate (OPS-122.2)', () => {
  it('refuses to build when VITE_API_URL is set nowhere', () => {
    const run = runGate();
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('Missing required environment variable(s): VITE_API_URL');
    expect(run.stderr).toContain('Refusing to build the Operations Panel');
  });

  it('accepts canonical VITE_API_URL supplied only by .env.local', () => {
    const run = runGate({ files: { '.env.local': `VITE_API_URL=${ORIGIN}\n` } });
    expect(run.status).toBe(0);
    expect(run.stdout).toContain('VITE_API_URL is set (from .env.local)');
  });

  it('refuses a localhost origin unless ALLOW_LOCAL_API_URL=true', () => {
    const refused = runGate({ env: { REACT_APP_API_URL: 'http://localhost:3000' } });
    expect(refused.status).toBe(1);
    expect(refused.stderr).toContain('points at localhost/127.0.0.1');

    const allowed = runGate({
      env: { REACT_APP_API_URL: 'http://localhost:3000', ALLOW_LOCAL_API_URL: 'true' },
    });
    expect(allowed.status).toBe(0);
  });

  it('accepts the REACT_APP_API_URL migration alias supplied only by .env.local', () => {
    const run = runGate({ files: { '.env.local': `REACT_APP_API_URL=${ORIGIN}\n` } });
    expect(run.status).toBe(0);
    expect(run.stdout).toContain('REACT_APP_API_URL is set (from .env.local)');
  });

  it('reports the process environment as the origin when no file sets the value', () => {
    const run = runGate({ env: { REACT_APP_API_URL: ORIGIN } });
    expect(run.status).toBe(0);
    expect(run.stdout).toContain('REACT_APP_API_URL is set (from process environment)');
    expect(run.stdout).not.toContain('undefined');
  });

  it('prefers the shell environment over .env.local', () => {
    const run = runGate({
      env: { REACT_APP_API_URL: ORIGIN },
      files: { '.env.local': 'REACT_APP_API_URL=https://should-not-be-used.example.com\n' },
    });
    expect(run.status).toBe(0);
    expect(run.stdout).toContain('from process environment');
  });

  it('still refuses a localhost origin that comes from .env.local', () => {
    const run = runGate({ files: { '.env.local': 'REACT_APP_API_URL=http://127.0.0.1:3000\n' } });
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('points at localhost/127.0.0.1');
  });

  it('never prints the configured origin value', () => {
    const fromFile = runGate({ files: { '.env.local': `REACT_APP_API_URL=${ORIGIN}\n` } });
    const fromProcess = runGate({ env: { REACT_APP_API_URL: ORIGIN } });
    expect(fromFile.stdout + fromFile.stderr).not.toContain(ORIGIN);
    expect(fromProcess.stdout + fromProcess.stderr).not.toContain(ORIGIN);
  });

  it('does not read .env.local when NODE_ENV=test (the repository hermetic gate path)', () => {
    const run = runGate({ nodeEnv: 'test', files: { '.env.local': `VITE_API_URL=${ORIGIN}\n` } });
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('Missing required environment variable(s): VITE_API_URL');
  });
});
