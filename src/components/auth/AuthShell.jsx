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
        <Box
          sx={{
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

        <Box sx={{ p: { xs: 3, sm: 5, md: 6 }, display: "flex", flexDirection: "column", justifyContent: "center" }}>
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
