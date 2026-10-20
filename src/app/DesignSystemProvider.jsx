import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { CacheProvider } from "@emotion/react";
import createCache from "@emotion/cache";
import { prefixer } from "stylis";
import rtlPlugin from "stylis-plugin-rtl";

import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import useMediaQuery from "@mui/material/useMediaQuery";

import { getYaraTheme } from "../theme";

/**
 * RTL styling engine (OPS-025): the official MUI approach — an emotion cache
 * whose stylis pipeline mirrors component styles for direction: rtl, applied
 * on top of the rtl-direction theme. Deterministic cache key keeps styles
 * stable across the app.
 *
 * Build note: `stylis-plugin-rtl@2.1.1` ships `dist/stylis-rtl.js.map` whose
 * `sources` point at `../src/stylis-rtl.ts`, a file that is not in the published
 * tarball, and it has no `sourcesContent`. Webpack's source-map-loader therefore
 * prints "Failed to parse source map … stylis-rtl.ts: ENOENT" on every
 * production build. The warning is cosmetic (exit code 0, bundle unaffected) and
 * upstream has no newer release to fix it. It is NOT silenced with
 * GENERATE_SOURCEMAP=false, because that would also throw away this panel's own
 * production source maps. See README → "Known build warning".
 */
const rtlCache = createCache({
  key: "muirtl",
  stylisPlugins: [prefixer, rtlPlugin],
});

export const THEME_MODE_STORAGE_KEY = "yara-panel-theme-mode";
const THEME_MODES = ["light", "dark", "system"];

export const ThemeModeContext = createContext(null);

/**
 * Theme-mode state seam: `{ mode, resolvedMode, setMode }` where mode is the
 * stored preference (light | dark | system) and resolvedMode is what is
 * actually rendered. Returns null outside the provider so shell primitives
 * stay renderable in isolation (unit tests mount them bare).
 */
export function useThemeMode() {
  return useContext(ThemeModeContext);
}

function readStoredMode() {
  try {
    const stored = window.localStorage.getItem(THEME_MODE_STORAGE_KEY);
    return THEME_MODES.includes(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

/**
 * AppProviders: design-system shell around the whole tree — RTL cache,
 * MUI theme (direction: rtl, Persian typography, no text mutation) and
 * CssBaseline. Session/query providers stay OUTSIDE (index.js).
 *
 * The one piece of state this provider owns is the color-mode preference:
 * it is a presentation concern, persisted to localStorage (never to the
 * account — no backend migration for a visual preference), defaulting to
 * the operating-system preference. The pre-hydration script in
 * public/index.html paints the correct background before first render.
 */
export default function DesignSystemProvider({ children }) {
  const systemPrefersDark = useMediaQuery("(prefers-color-scheme: dark)", { noSsr: true });
  const [mode, setModeState] = useState(readStoredMode);

  const resolvedMode = mode === "system" ? (systemPrefersDark ? "dark" : "light") : mode;
  const theme = useMemo(() => getYaraTheme(resolvedMode), [resolvedMode]);

  const setMode = useCallback((next) => {
    if (!THEME_MODES.includes(next)) return;
    setModeState(next);
    try {
      window.localStorage.setItem(THEME_MODE_STORAGE_KEY, next);
    } catch {
      // Persistence is best-effort; the in-memory choice still applies.
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedMode;
    document.documentElement.style.colorScheme = resolvedMode;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", theme.palette.background.default);
    }
  }, [resolvedMode, theme]);

  const contextValue = useMemo(
    () => ({ mode, resolvedMode, setMode }),
    [mode, resolvedMode, setMode],
  );

  return (
    <CacheProvider value={rtlCache}>
      <ThemeModeContext.Provider value={contextValue}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          {children}
        </ThemeProvider>
      </ThemeModeContext.Provider>
    </CacheProvider>
  );
}
