import { createTheme } from "@mui/material/styles";

/**
 * THE design system of the Operations Panel (OPS-025).
 * - RTL-first: the panel is a Persian (fa) product, so direction is rtl at
 *   the theme level AND at the document level (public/index.html), with the
 *   official MUI RTL stylis plugin mirroring component styles.
 * - No remote webfonts: the stack starts with Vazirmatn when the user has
 *   it installed and degrades to system fonts — no third-party font CDN,
 *   no layout shift, no external dependency at runtime.
 * - Persian text must never be force-capitalized or letter-spaced, so
 *   textTransform is none everywhere.
 */
export const theme = createTheme({
  direction: "rtl",
  palette: {
    mode: "light",
    primary: { main: "#0f766e", contrastText: "#ffffff" }, // teal 700 — سلامت
    secondary: { main: "#6d28d9" }, // violet 700
    error: { main: "#b91c1c" },
    warning: { main: "#b45309" },
    success: { main: "#15803d" },
    background: { default: "#f1f5f9", paper: "#ffffff" },
    divider: "#e2e8f0",
  },
  typography: {
    fontFamily:
      '"Vazirmatn", "IRANSans", "Segoe UI", Tahoma, Arial, sans-serif',
    h5: { fontWeight: 700 },
    h6: { fontWeight: 700 },
    button: { textTransform: "none", fontWeight: 600 },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { textTransform: "none", borderRadius: 12 },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { borderRadius: 12 },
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
