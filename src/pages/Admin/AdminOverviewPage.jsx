import { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import Skeleton from "@mui/material/Skeleton";

import { useAdminOverview } from "../../api/hooks";

/**
 * OPS-030 — Admin Overview: EVERY number comes from GET /admin/overview
 * (real aggregate queries). States are honest:
 *   loading  → skeletons (never a fabricated 0);
 *   error    → truthful error + retry;
 *   success  → the real values (a real zero is shown as zero — that is data).
 * There are NO drill-down links yet: the users/audit/rosters routes are later
 * OPS steps of this phase — a link to a non-existent route would be a lie.
 */
const RANGES = [
  { key: "7", label: "۷ روز گذشته", days: 7 },
  { key: "30", label: "۳۰ روز گذشته", days: 30 },
  { key: "90", label: "۹۰ روز گذشته", days: 90 },
];

function isoDaysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

function KpiCard({ label, value, hint, loading }) {
  return (
    <Card role="group" aria-label={label}>
      <CardContent>
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="h4" sx={{ mt: 1, fontWeight: 700 }}>
          {loading ? <Skeleton width={72} /> : value}
        </Typography>
        {hint ? (
          <Typography variant="caption" color="text.secondary">
            {hint}
          </Typography>
        ) : null}
      </CardContent>
    </Card>
  );
}

export default function AdminOverviewPage() {
  const [rangeKey, setRangeKey] = useState("30");
  // Stable identity per selection: a fresh object every render would change
  // the React Query key on every render and loop refetches forever.
  const range = useMemo(
    () => ({ from: isoDaysAgo(RANGES.find((r) => r.key === rangeKey).days) }),
    [rangeKey],
  );
  const { data, isPending, isError, refetch } = useAdminOverview(range);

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
            نمای کلی پلتفرم
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            همهٔ اعداد از پرس‌و‌جوهای تجمیعی واقعی پایگاه‌داده می‌آیند.
          </Typography>
        </div>

        <TextField
          select
          size="small"
          label="بازهٔ کاربران جدید"
          value={rangeKey}
          onChange={(e) => setRangeKey(e.target.value)}
          sx={{ minWidth: 160 }}
        >
          {RANGES.map((r) => (
            <MenuItem key={r.key} value={r.key}>
              {r.label}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      {isError && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          action={
            <Button color="inherit" size="small" onClick={() => refetch()}>
              تلاش مجدد
            </Button>
          }
        >
          دریافت نمای کلی ناموفق بود؛ لطفاً دوباره تلاش کنید.
        </Alert>
      )}

      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard label="کل کاربران" value={data?.users?.total} loading={isPending} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard label="کاربران فعال" value={data?.users?.active} loading={isPending} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard
            label="کاربران جدید"
            value={data?.users?.new_in_range}
            hint="در بازهٔ انتخاب‌شده"
            loading={isPending}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard
            label="هشدارها: درخواست‌های در انتظار تأیید"
            value={data?.alerts?.pending_verifications}
            hint="پرونده‌های تأیید پزشک/داروخانه"
            loading={isPending}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard label="محتوای منتشرشده" value={data?.content?.published} loading={isPending} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard label="محتوای زمان‌بندی‌شده" value={data?.content?.scheduled} loading={isPending} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard label="تمدیدهای در انتظار" value={data?.refills?.pending} loading={isPending} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard label="داروخانه‌های فعال" value={data?.pharmacies?.active} loading={isPending} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard
            label="پزشکان فعال"
            value={data?.doctors?.active}
            hint="حساب فعال + تأییدشده"
            loading={isPending}
          />
        </Grid>
      </Grid>
    </Box>
  );
}
