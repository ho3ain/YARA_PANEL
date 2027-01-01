import { Box, Paper, Typography } from "@mui/material";

import ThemeModeToggle from "../layout/ThemeModeToggle";

/**
 * The one auth surface for login/register: deep-teal brand panel + form on a
 * token surface. Flat brand color (no gradient/glass), token borders, and the
 * same light/dark behavior as the operations shell.
 */
export default function AuthShell({ panelTitle, panelText, formTitle, children, footer }) {
  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        bgcolor: "background.default",
        px: 2,
        py: 4,
      }}
    >
      <Paper
        elevation={0}
        sx={{
          position: "relative",
          width: "100%",
          maxWidth: 1024,
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "5fr 6fr" },
          overflow: "hidden",
          border: 1,
          borderColor: "divider",
          borderRadius: "24px",
        }}
      >
        {/* Decorative only: a quiet wordmark, not an interactive brand asset.
            The existing public PNGs are a generic React atom placeholder, so
            they are intentionally not presented as the Yara identity. */}
        <Box
          aria-hidden="true"
          sx={{
            position: "absolute",
            inset: 0,
            display: "grid",
            placeItems: "center",
            overflow: "hidden",
            pointerEvents: "none",
            zIndex: 0,
          }}
        >
          <Typography
            component="span"
            sx={{
              color: (t) => (t.palette.mode === "dark" ? "primary.light" : "primary.main"),
              fontSize: { xs: 72, md: 128 },
              fontWeight: 900,
              letterSpacing: "0.16em",
              lineHeight: 1,
              opacity: 0.055,
              transform: "rotate(-12deg)",
              userSelect: "none",
              whiteSpace: "nowrap",
            }}
          >
            YARA
          </Typography>
        </Box>

        <Box
          sx={{
            position: "relative",
            zIndex: 1,
            display: { xs: "none", md: "flex" },
            flexDirection: "column",
            justifyContent: "center",
            p: 6,
            bgcolor: (t) => (t.palette.mode === "dark" ? "background.paper" : "primary.dark"),
            color: (t) => (t.palette.mode === "dark" ? "text.primary" : "primary.contrastText"),
            borderInlineEnd: "1px solid",
            borderColor: "divider",
          }}
        >
          <Typography variant="h4" fontWeight="bold" mb={2}>
            {panelTitle}
          </Typography>
          <Typography variant="body1" sx={{ opacity: 0.9 }}>
            {panelText}
          </Typography>
        </Box>

        <Box
          sx={{
            position: "relative",
            zIndex: 1,
            p: { xs: 3, sm: 5, md: 6 },
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 1 }}>
            <ThemeModeToggle />
          </Box>
          <Typography variant="h5" fontWeight="bold" textAlign="center" mb={4}>
            {formTitle}
          </Typography>

          {children}

          {footer}
        </Box>
      </Paper>
    </Box>
  );
}
