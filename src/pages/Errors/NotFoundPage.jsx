import { Box, Typography, Button } from "@mui/material";
import { Link } from "react-router-dom";

/** 404 — the honest not-found screen. */
export default function NotFoundPage() {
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
        ۴۰۴
      </Typography>
      <Typography variant="h6" fontWeight={700}>
        صفحه پیدا نشد
      </Typography>
      <Typography variant="body2" color="text.secondary">
        آدرسی که باز کرده‌اید وجود ندارد یا جابه‌جا شده است.
      </Typography>
      <Button component={Link} to="/" variant="contained" sx={{ mt: 1 }}>
        رفتن به صفحهٔ اصلی
      </Button>
    </Box>
  );
}
