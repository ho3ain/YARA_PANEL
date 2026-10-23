import { Box, Typography, Paper, Link, Divider } from "@mui/material";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";

import pkg from "../../../package.json";
import { API_URL } from "../../config/env";

/**
 * OPS-123.7 — the operations Help page.
 *
 * REAL resources only, in the spirit of the standing rules (no «به‌زودی»,
 * no '#' placeholders, no invented contact channels):
 *   - the interactive API contract (Swagger UI served by the configured
 *     backend itself, at {VITE_API_URL}/api/docs — the same origin the
 *     panel is already pointed at);
 *   - the operator documentation that actually ships in the backend
 *     repository (docs/production/*), listed by their real paths;
 *   - the deployed panel version, read from the package manifest.
 *
 * Support channels are environment configuration (they belong to the
 * patient app's env and the runbooks), so this page states where they are
 * documented instead of inventing an address.
 */
export default function HelpPage() {
  const apiDocsUrl = `${API_URL?.replace(/\/+$/, "") ?? ""}/api/docs`;

  return (
    <Box sx={{ maxWidth: 720, mx: "auto" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 3 }}>
        <HelpOutlineIcon color="primary" />
        <Typography variant="h5" fontWeight={700}>
          راهنما
        </Typography>
      </Box>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          مستندات پلتفرم عملیات
        </Typography>
        <Typography variant="body2" color="text.secondary" paragraph>
          این پنل، سطح عملیاتی پلتفرم سلامت یاراست. کارپوشه‌های پشتیبانی،
          داروخانه، پزشک و مدیریت سیستم از همین مسیر ناوبری در دسترس‌اند و
          دسترسی هر نقش در روتر کنترل می‌شود.
        </Typography>
        <Link
          href={apiDocsUrl}
          target="_blank"
          rel="noopener noreferrer"
          underline="hover"
        >
          مستندات تعاملی API (Swagger — همان سروری که پنل به آن وصل است)
        </Link>
      </Paper>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          اسناد بهره‌برداری (مخزن salamat_backend → docs/production)
        </Typography>
        <ul style={{ margin: 0, paddingRight: 20 }}>
          <li>
            <Typography variant="body2">PRODUCTION-RUNBOOK.md — راه‌اندازی و بهره‌برداری</Typography>
          </li>
          <li>
            <Typography variant="body2">RELEASE-CHECKLIST.md — چک‌لیست انتشار</Typography>
          </li>
          <li>
            <Typography variant="body2">ROLLBACK-RUNBOOK.md — بازگشت از انتشار</Typography>
          </li>
          <li>
            <Typography variant="body2">OBSERVABILITY-RUNBOOK.md — رهگیری رخداد با X-Request-Id</Typography>
          </li>
          <li>
            <Typography variant="body2">ENVIRONMENT-CONFIG.md — قرارداد متغیرهای محیطی</Typography>
          </li>
          <li>
            <Typography variant="body2">DATA-RETENTION.md — سیاست نگهداشت و حذف داده</Typography>
          </li>
          <li>
            <Typography variant="body2">LICENSES.md — فهرست مجوزهای وابستگی‌ها</Typography>
          </li>
        </ul>
        <Divider sx={{ my: 2 }} />
        <Typography variant="body2" color="text.secondary">
          کانال‌های پشتیبانی کاربران نهایی، پیکربندی محیطی است و در
          ENVIRONMENT-CONFIG.md و OBSERVABILITY-RUNBOOK.md مستند شده است؛
          در این صفحه نشانی‌ای جعل نمی‌شود.
        </Typography>
      </Paper>

      <Paper sx={{ p: 3 }}>
        <Typography variant="body2" color="text.secondary">
          نسخهٔ پنل: <strong>{pkg.version}</strong>
        </Typography>
      </Paper>
    </Box>
  );
}
