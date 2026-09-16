import { CacheProvider } from "@emotion/react";
import createCache from "@emotion/cache";
import { prefixer } from "stylis";
import rtlPlugin from "stylis-plugin-rtl";

import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";

import { theme } from "../theme";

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

/**
 * AppProviders: design-system shell around the whole tree — RTL cache,
 * MUI theme (direction: rtl, Persian typography, no text mutation) and
 * CssBaseline. Session/query providers stay OUTSIDE (index.js) so the
 * design system never owns state.
 */
export default function DesignSystemProvider({ children }) {
  return (
    <CacheProvider value={rtlCache}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </CacheProvider>
  );
}
