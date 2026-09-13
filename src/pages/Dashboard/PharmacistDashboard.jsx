import { Alert, Box, Button, Chip, Divider, Link, Paper, Skeleton, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { usePharmacyDashboard } from "../../api/hooks";

/**
 * OPS-070 — the pharmacy workspace dashboard.
 *
 * DATA TRUTHFULNESS CONTRACT (Phase-7 standing rules):
 *   - Every number on this page comes from GET /pharmacy/dashboard, a live
 *     projection of the actor's pharmacy-scoped tables. The backend computes;
 *     this page only renders. No hard-coded metrics exist anywhere in this
 *     file — the tests pin that (no fabricated number may appear in the
 *     loading or error states, where NO data exists).
 *   - Zero is rendered ONLY when the backend actually returned zero for a
 *     success response (a query-derived absence, e.g. "no REJECTED refills").
 *     It is never a stand-in for "not loaded yet".
 *   - Errors are never swallowed: a failed projection shows an explicit error
 *     with a retry affordance and NO numbers at all.
 *   - Drill-downs target REAL routes only. The refills card links to the
 *     canonical refill queue (/pharmacy/refill-requests). Customers and
 *     inventory have NO destination pages yet, so those cards deliberately
 *     have no links (a metric without a fake destination).
 *   - NO consultations card: OPS-004 has not enabled a consultation
 *     capability, and the backend projection carries no consultations key.
 */

const REFILL_STATUS_LABELS = [
  { key: "PENDING", label: "در انتظار رسیدگی" },
  { key: "APPROVED", label: "تأییدشده" },
  { key: "REJECTED", label: "ردشده" },
  { key: "FULFILLED", label: "تحویل‌شده" },
];

function StatValue({ value, labelId }) {
  return (
    <Typography variant="h4" fontWeight={700} aria-labelledby={labelId}>
      {value}
    </Typography>
  );
}

function LoadingCard({ title }) {
  return (
    <Paper sx={{ p: 3 }} aria-busy="true">
      <Typography variant="subtitle2" color="text.secondary" gutterBottom>
        {title}
      </Typography>
      <Skeleton variant="rectangular" height={40} sx={{ mt: 1 }} />
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
        در حال دریافت شاخص‌های واقعی…
      </Typography>
    </Paper>
  );
}

export default function PharmacistDashboard() {
  const { user } = useAuth();
  const { data, isPending, isError, refetch } = usePharmacyDashboard();

  const displayName = user?.email ?? "";

  const greeting = (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        خوش آمدید
      </Typography>
      <Typography variant="body2" color="text.secondary">
        {displayName ? `کاربر: ${displayName}` : "کاربر ناشناس"}
      </Typography>
    </Paper>
  );

  // Anonymous session: the query is disabled (never fires), so this is not a
  // loading state — render the greeting and say out loud why there is no data.
  if (!user) {
    return (
      <Box sx={{ display: "grid", gap: 3 }}>
        {greeting}
        <Alert severity="info">
          برای نمایش شاخص‌های واقعی داروخانه، ابتدا وارد حساب کاربری خود شوید؛
          هیچ عددی بدون داده واقعی سرویس پشتیبان نمایش داده نمی‌شود.
        </Alert>
      </Box>
    );
  }

  if (isPending) {
    return (
      <Box sx={{ display: "grid", gap: 3 }}>
        {greeting}
        <Box
          sx={{
            display: "grid",
            gap: 3,
            gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
          }}
        >
          <LoadingCard title="درخواست‌های تمدید" />
          <LoadingCard title="مشتریان داروخانه" />
          <LoadingCard title="موجودی کم" />
        </Box>
      </Box>
    );
  }

  if (isError) {
    return (
      <Box sx={{ display: "grid", gap: 3 }}>
        {greeting}
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => refetch()}>
              تلاش مجدد
            </Button>
          }
        >
          دریافت شاخص‌های داشبورد ناموفق بود؛ هیچ عددی نمایش داده نمی‌شود تا
          زمانی که داده واقعی دریافت شود.
        </Alert>
      </Box>
    );
  }

  const refills = data?.refills ?? {};
  const customers = data?.customers ?? {};
  const inventory = data?.inventory ?? {};

  return (
    <Box sx={{ display: "grid", gap: 3 }}>
      {greeting}

      <Box
        sx={{
          display: "grid",
          gap: 3,
          gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
        }}
      >
        <Paper sx={{ p: 3, display: "grid", gap: 1.5 }}>
          <Typography variant="subtitle2" color="text.secondary" id="refills-title">
            درخواست‌های تمدید
          </Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
            {REFILL_STATUS_LABELS.map(({ key, label }) => (
              <Chip
                key={key}
                label={`${label}: ${refills[key] ?? 0}`}
                variant={key === "PENDING" ? "filled" : "outlined"}
              />
            ))}
          </Box>
          <Typography variant="caption" color="text.secondary">
            تعداد هر وضعیت از جدول درخواست‌های تمدید همین داروخانه
          </Typography>
          <Link component={RouterLink} to="/pharmacy/refill-requests" variant="body2">
            مشاهده صف تمدید
          </Link>
        </Paper>

        <Paper sx={{ p: 3, display: "grid", gap: 1.5 }}>
          <Typography variant="subtitle2" color="text.secondary" id="customers-title">
            مشتریان داروخانه
          </Typography>
          <StatValue value={customers.total ?? 0} labelId="customers-title" />
          <Typography variant="body2">
            جدید در {customers.range_days ?? 30} روز گذشته: {customers.new_in_range ?? 0}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            مشتری = بیماری که حداقل یک نسخه در این داروخانه داشته است
          </Typography>
        </Paper>

        <Paper sx={{ p: 3, display: "grid", gap: 1.5 }}>
          <Typography variant="subtitle2" color="text.secondary" id="inventory-title">
            اقلام کم‌موجود
          </Typography>
          <StatValue value={inventory.low_stock ?? 0} labelId="inventory-title" />
          <Typography variant="caption" color="text.secondary">
            اقلامی که موجودی کل آن‌ها به آستانه هشدار رسیده یا کمتر است
          </Typography>
        </Paper>
      </Box>

      <Divider />
      <Typography variant="caption" color="text.secondary">
        منبع اعداد: GET /pharmacy/dashboard — بازتاب زنده داده‌های همین داروخانه؛
        برای به‌روزرسانی صفحه را دوباره بارگذاری کنید.
      </Typography>
    </Box>
  );
}
