import { createTheme } from "@mui/material/styles";

/**
 * THE design system of the Operations Panel (OPS-025, unified 2026-10).
 *
 * - One product, one language: every value here mirrors the canonical YARA
 *   tokens (`yara-design-system/tokens.json` in the workspace root) — the
 *   website-led deep-teal brand family, the app's text-safe semantic pairs,
 *   Estedad as the single Persian typeface.
 * - RTL-first: the panel is a Persian (fa) product, so direction is rtl at
 *   the theme level AND at the document level (public/index.html), with the
 *   official MUI RTL stylis plugin mirroring component styles.
 * - Estedad is self-hosted (WOFF2 in `src/assets/fonts`, loaded from
 *   `src/index.css`) — the typeface no longer depends on whatever happens to
 *   be installed on the operator's machine, and no third-party font CDN is
 *   involved.
 * - Persian text is never force-capitalized or letter-spaced:
 *   `textTransform: none` and `letterSpacing: 0` on every variant.
 * - Dark is a first-class hierarchy over the brand's deep teal
 *   (#0B2623 base), never pure black and never an inversion of light.
 *   Components consume semantic slots (`background.paper`, `text.secondary`,
 *   `action.selected`…); hardcoding a hex outside this file is a defect.
 */

const FONT_FAMILY = '"Estedad", "Segoe UI", Tahoma, Arial, sans-serif';

const PALETTES = {
  light: {
    mode: "light",
    primary: { main: "#174a46", light: "#3f9573", dark: "#103733", contrastText: "#ffffff" },
    // secondary is the product's informational steel-teal; `info` aliases it
    // on purpose — scheduled / in-progress states ARE informational states.
    secondary: { main: "#39758a", light: "#4f91a6", dark: "#2c5d6d", contrastText: "#ffffff" },
    info: { main: "#39758a", light: "#4f91a6", dark: "#2c5d6d", contrastText: "#ffffff" },
    success: { main: "#466b2d", light: "#6f9f45", dark: "#385724", contrastText: "#ffffff" },
    warning: { main: "#8d6800", light: "#d6a600", dark: "#755600", contrastText: "#ffffff" },
    error: { main: "#b9344a", light: "#d6455d", dark: "#912b3d", contrastText: "#ffffff" },
    background: { default: "#f6f5f0", paper: "#ffffff" },
    text: {
      primary: "#174a46",
      secondary: "rgba(23, 74, 70, 0.74)",
      disabled: "rgba(23, 74, 70, 0.42)",
    },
    divider: "rgba(23, 74, 70, 0.14)",
    action: {
      active: "rgba(23, 74, 70, 0.72)",
      hover: "rgba(23, 74, 70, 0.06)",
      selected: "rgba(23, 74, 70, 0.12)",
      disabled: "rgba(23, 74, 70, 0.42)",
      disabledBackground: "rgba(23, 74, 70, 0.12)",
      focus: "rgba(63, 149, 115, 0.28)",
    },
  },
  dark: {
    mode: "dark",
    // On dark, the brand lightens to the website's on-dark mint scale with
    // deep-teal text on top — the same rule the app's dark theme follows.
    primary: { main: "#8fd3b5", light: "#b8e8d4", dark: "#5faf8f", contrastText: "#0b2623" },
    secondary: { main: "#d9eef4", light: "#eff7fa", dark: "#4f91a6", contrastText: "#2c5d6d" },
    info: { main: "#d9eef4", light: "#eff7fa", dark: "#4f91a6", contrastText: "#2c5d6d" },
    // Semantic mains on dark are the pale text-safe steps with deep ink for
    // filled surfaces — readable as text on #0b2623 and as filled chips.
    success: { main: "#e1f0d6", light: "#f1f8ec", dark: "#6f9f45", contrastText: "#466b2d" },
    warning: { main: "#fff0b8", light: "#fff9e6", dark: "#d6a600", contrastText: "#755600" },
    error: { main: "#ffdde2", light: "#fff1f3", dark: "#d6455d", contrastText: "#912b3d" },
    background: { default: "#0b2623", paper: "#0f3b37" },
    text: {
      primary: "#f6f5f0",
      secondary: "#b8e8d4",
      disabled: "rgba(246, 245, 240, 0.38)",
    },
    divider: "rgba(246, 245, 240, 0.14)",
    action: {
      active: "rgba(246, 245, 240, 0.72)",
      hover: "rgba(246, 245, 240, 0.07)",
      selected: "rgba(143, 211, 181, 0.18)",
      disabled: "rgba(246, 245, 240, 0.38)",
      disabledBackground: "rgba(246, 245, 240, 0.12)",
      focus: "rgba(143, 211, 181, 0.32)",
    },
  },
};

const noTracking = { letterSpacing: 0 };

export function getYaraTheme(mode = "light") {
  const palette = PALETTES[mode] ?? PALETTES.light;

  return createTheme({
    direction: "rtl",
    palette,
    spacing: 8,
    breakpoints: {
      values: { xs: 0, sm: 600, md: 900, lg: 1200, xl: 1536 },
    },
    typography: {
      fontFamily: FONT_FAMILY,
      htmlFontSize: 16,
      fontSize: 14,
      h1: { fontSize: "2.5rem", lineHeight: 1.3, fontWeight: 600, ...noTracking },
      h2: { fontSize: "2rem", lineHeight: 1.3125, fontWeight: 600, ...noTracking },
      h3: { fontSize: "1.75rem", lineHeight: 1.357, fontWeight: 600, ...noTracking },
      h4: { fontSize: "1.5rem", lineHeight: 1.417, fontWeight: 600, ...noTracking },
      h5: { fontSize: "1.25rem", lineHeight: 1.5, fontWeight: 700, ...noTracking },
      h6: { fontSize: "1.125rem", lineHeight: 1.556, fontWeight: 700, ...noTracking },
      subtitle1: { fontSize: "1rem", lineHeight: 1.625, fontWeight: 500, ...noTracking },
      subtitle2: { fontSize: "0.875rem", lineHeight: 1.571, fontWeight: 500, ...noTracking },
      body1: { fontSize: "1rem", lineHeight: 1.625, fontWeight: 400, ...noTracking },
      body2: { fontSize: "0.875rem", lineHeight: 1.571, fontWeight: 400, ...noTracking },
      button: { fontSize: "0.875rem", lineHeight: 1.571, fontWeight: 600, textTransform: "none", ...noTracking },
      caption: { fontSize: "0.75rem", lineHeight: 1.5, fontWeight: 400, ...noTracking },
      overline: { fontSize: "0.75rem", lineHeight: 1.5, fontWeight: 500, textTransform: "none", ...noTracking },
    },
    shape: { borderRadius: 12 },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          ":root": { colorScheme: mode },
          body: {
            backgroundColor: palette.background.default,
            color: palette.text.primary,
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: { textTransform: "none", borderRadius: 12, boxShadow: "none" },
          contained: {
            boxShadow: "none",
            "&:hover": { boxShadow: "none" },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          // No elevation overlay tint: surfaces are exactly the token color,
          // separated by borders/contrast — in both modes.
          root: { borderRadius: 12, backgroundImage: "none" },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: { borderRadius: 16 },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: { borderRadius: 12 },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: { fontWeight: 500 },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: { borderRadius: 12 },
        },
      },
      MuiSkeleton: {
        styleOverrides: {
          root: { backgroundColor: palette.action.hover },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: { textTransform: "none" },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: { borderColor: palette.divider },
        },
      },
      MuiTooltip: {
        styleOverrides: {
          // Persian tooltips must not inherit uppercase transforms
          tooltip: { textTransform: "none", direction: "rtl" },
        },
      },
    },
  });
}

/** Back-compat: the original light theme export. */
export const theme = getYaraTheme("light");
export const lightTheme = theme;
export const darkTheme = getYaraTheme("dark");
