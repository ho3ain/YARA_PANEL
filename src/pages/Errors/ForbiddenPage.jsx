import { Box, Typography, Button } from "@mui/material";
import { Link, useNavigate } from "react-router-dom";

/**
 * 403 — the honest denial screen. Route hiding is UX; this page documents the
 * denial and offers the way back to an allowed workspace.
 */
export default function ForbiddenPage({ reason, fallbackPath }) {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        minHeight: "60vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 2,
        textAlign: "center",
        px: 3,
      }}
    >
      <Typography variant="h3" fontWeight={800} color="text.secondary">
        ۴۰۳
      </Typography>
      <Typography variant="h6" fontWeight={700}>
        دسترسی مجاز نیست
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 460 }}>
        {reason ?? "شما به این بخش دسترسی ندارید."}
      </Typography>

      {fallbackPath ? (
        <Button component={Link} to={fallbackPath} variant="contained" sx={{ mt: 1 }}>
          بازگشت به فضای کاری من
        </Button>
      ) : (
        <Button onClick={() => navigate(-1)} variant="outlined" sx={{ mt: 1 }}>
          بازگشت
        </Button>
      )}
    </Box>
  );
}
