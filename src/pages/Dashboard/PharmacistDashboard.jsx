import { Alert, Box, Paper, Typography } from "@mui/material";

import { useAuth } from "../../context/AuthContext";

/**
 * The dashboard is deliberately honest: there are NO KPI APIs on the pharmacy
 * workspace contract yet (Phase 3 owns real overview endpoints), so this page
 * renders zero fabricated numbers — only the signed-in identity and an explicit
 * "unavailable" state where aggregate cards will appear once real APIs exist.
 */
export default function PharmacistDashboard() {
  const { user } = useAuth();

  const displayName = user?.email ?? "";

  return (
    <Box sx={{ display: "grid", gap: 3 }}>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h5" fontWeight={700} gutterBottom>
          خوش آمدید
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {displayName ? `کاربر: ${displayName}` : "کاربر ناشناس"}
        </Typography>
      </Paper>

      <Alert severity="info">
        هنوز هیچ شاخص آماری از سرویس‌های پشتیبان برای این فضای کاری ارائه نشده
        است؛ به‌جای نمایش اعداد ساختگی، این بخش تا فراهم‌شدن APIهای واقعی خالی
        نگه داشته می‌شود.
      </Alert>
    </Box>
  );
}
