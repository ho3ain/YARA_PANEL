import { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  MenuItem,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import Skeleton from "@mui/material/Skeleton";

import { useAdminAnalyticsSummary } from "../../../api/hooks";

/**
 * OPS-102 — operations analytics (admin workspace).
 *
 * EVERY number comes from GET /admin/analytics/summary — server-side GROUP BY
 * over the real tables. The panel never aggregates, never invents a metric,
 * and never draws a fake zero on a failed/unavailable request:
 *   loading          → skeletons;
 *   error / 403      → truthful alert (403 is a permission fact, not an error to retry into);
 *   empty range      → an explicit "no events" note (a real empty state);
 *   success          → by_status cards + the dense UTC-day trend the server sent.
 *
 * The trend is a minimal inline SVG bar chart — no chart library was added
 * (the repo has none; a dependency is not justified for one bar series).
 * Day labels render Jalali via Intl (fa-IR) — display-only; the request
 * always carries the server's ISO-8601 contract.
 */

const WORKSPACES = [
  { key: "support", label: "پشتیبانی" },
  { key: "pharmacy", label: "داروخانه" },
  { key: "content", label: "محتوا" },
];

const RANGES = [
  { key: "7", label: "۷ روز گذشته", days: 7 },
  { key: "30", label: "۳۰ روز گذشته", days: 30 },
  { key: "90", label: "۹۰ روز گذشته", days: 90 },
];

const STATUS_LABELS = {
  support: {
    NEW: "جدید",
    OPEN: "باز",
    IN_PROGRESS: "در حال بررسی",
    WAITING_USER: "در انتظار کاربر",
    RESOLVED: "حل‌شده",
    CLOSED: "بسته",
  },
  pharmacy: {
    PENDING: "در انتظار بررسی",
    APPROVED: "تأییدشده",
    REJECTED: "ردشده",
    FULFILLED: "تحویل‌شده",
  },
  content: {
    IMPRESSION: "نمایش",
    OPEN: "باز کردن",
    READ: "خواندن",
    SAVE: "ذخیره",
    HELPFUL: "مفید بود",
    NOT_HELPFUL: "مفید نبود",
    CTA_CLICK: "کلیک روی اقدام",
    HIDE: "پنهان‌سازی",
  },
};

function isoDaysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

const jalaliDay = (day) =>
  new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(
    new Date(`${day}T00:00:00Z`),
  );

const jalaliRange = (iso) =>
  new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(new Date(iso));

function TrendChart({ trend }) {
  if (!trend.length) return null;
  const max = Math.max(...trend.map((p) => p.count));
  if (max === 0) {
    return (
      <Typography variant="body2" color="text.secondary" sx={{ py: 4 }}>
        در هیچ روزی از این بازه رویدادی ثبت نشده است.
      </Typography>
    );
  }
  const WIDTH = 720;
  const HEIGHT = 160;
  const GAP = 4;
  const barWidth = Math.max(2, WIDTH / trend.length - GAP);
  return (
    <Box
      component="svg"
      role="img"
      aria-label="روند روزانهٔ رویدادها"
      sx={{ width: "100%", height: "auto", display: "block", color: "primary.main" }}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
    >
      {trend.map((point, index) => {
        const height = Math.round((point.count / max) * (HEIGHT - 24));
        return (
          <rect
            key={point.day}
            x={index * (barWidth + GAP)}
            y={HEIGHT - height}
            width={barWidth}
            height={height}
            rx={1}
            fill="currentColor"
          >
            <title>{`${jalaliDay(point.day)}: ${point.count.toLocaleString("fa-IR")}`}</title>
          </rect>
        );
      })}
    </Box>
  );
}

export default function AdminAnalyticsPage() {
  const [workspace, setWorkspace] = useState("support");
  const [rangeKey, setRangeKey] = useState("30");
  // Stable identity per selection: a fresh object every render would change
  // the React Query key on every render and loop refetches forever.
  const params = useMemo(() => {
    const days = RANGES.find((r) => r.key === rangeKey).days;
    return { workspace, from: isoDaysAgo(days) };
  }, [workspace, rangeKey]);
  const { data, isPending, isError, error, refetch } =
    useAdminAnalyticsSummary(params);

  const statusLabels = STATUS_LABELS[workspace] ?? {};
  const rows = Array.isArray(data?.by_status) ? data.by_status : [];
  const trend = Array.isArray(data?.trend) ? data.trend : [];

  return (
    <Box>
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          alignItems: { md: "center" },
          justifyContent: "space-between",
          gap: 2,
          mb: 3,
        }}
      >
        <div>
          <Typography variant="h5" fontWeight={700}>
            تحلیل عملیات
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            همهٔ اعداد از تجمیع سمت سرور روی داده‌های واقعی می‌آیند؛ هیچ عددی در
            مرورگر محاسبه نمی‌شود.
          </Typography>
        </div>

        <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
          <TextField
            select
            size="small"
            label="حوزه"
            value={workspace}
            onChange={(e) => setWorkspace(e.target.value)}
            sx={{ minWidth: 140 }}
          >
            {WORKSPACES.map((w) => (
              <MenuItem key={w.key} value={w.key}>
                {w.label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="بازه"
            value={rangeKey}
            onChange={(e) => setRangeKey(e.target.value)}
            sx={{ minWidth: 150 }}
          >
            {RANGES.map((r) => (
              <MenuItem key={r.key} value={r.key}>
                {r.label}
              </MenuItem>
            ))}
          </TextField>
        </Box>
      </Box>

      {isError && (
        <Alert
          severity={error?.status === 403 ? "warning" : "error"}
          sx={{ mb: 3 }}
          action={
            error?.status === 403 ? undefined : (
              <Button color="inherit" size="small" onClick={() => refetch()}>
                تلاش مجدد
              </Button>
            )
          }
        >
          {error?.status === 403
            ? "دسترسی به تحلیل عملیات ندارید."
            : "دریافت تحلیل ناموفق بود؛ لطفاً دوباره تلاش کنید."}
        </Alert>
      )}

      {isPending && (
        <Grid container spacing={2}>
          {[0, 1, 2, 3].map((i) => (
            <Grid item xs={12} sm={6} md={3} key={i}>
              <Card>
                <CardContent>
                  <Skeleton width="60%" />
                  <Skeleton width={72} sx={{ mt: 1 }} />
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {!isPending && !isError && rows.length === 0 && (
        <Alert severity="info">
          در این بازه هیچ رویدادی ثبت نشده است؛ به‌محض ثبت رویداد، تجمیع واقعی
          همین‌جا نمایش داده می‌شود.
        </Alert>
      )}

      {!isPending && !isError && rows.length > 0 && (
        <>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {rows.map((row) => (
              <Grid item xs={12} sm={6} md={3} key={row.key}>
                <Card role="group" aria-label={statusLabels[row.key] ?? row.key}>
                  <CardContent>
                    <Typography variant="body2" color="text.secondary">
                      {statusLabels[row.key] ?? row.key}
                    </Typography>
                    <Typography variant="h4" sx={{ mt: 1, fontWeight: 700 }}>
                      {row.count.toLocaleString("fa-IR")}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          <Paper sx={{ p: 2 }}>
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 1,
                mb: 2,
              }}
            >
              <Typography variant="subtitle1" fontWeight={700}>
                روند روزانه
              </Typography>
              {data?.range ? (
                <Typography variant="caption" color="text.secondary">
                  {jalaliRange(data.range.from)} تا {jalaliRange(data.range.to)}{" "}
                  — مجموع: {(data.total ?? 0).toLocaleString("fa-IR")}
                </Typography>
              ) : null}
            </Box>
            <TrendChart trend={trend} />
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", mt: 1 }}
            >
              روزها به وقت UTC دسته‌بندی شده‌اند؛ صفر یعنی در آن روز رویدادی
              ثبت نشده است.
            </Typography>
          </Paper>
        </>
      )}
    </Box>
  );
}
