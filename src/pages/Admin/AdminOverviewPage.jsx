import { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  Link,
  ListItemButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import Skeleton from "@mui/material/Skeleton";
import { Link as RouterLink } from "react-router-dom";

import {
  useAdminAudit,
  useAdminOverview,
  useAdminOverviewHealth,
  useAdminOverviewTrend,
} from "../../api/hooks";

/**
 * OPS-030 + DASHBOARD UPGRADE — Enterprise Admin Dashboard.
 *
 * TRUTH RULES (unchanged from OPS-030, now applied to every layer):
 *   - EVERY number/chart/status/activity comes from a real backend endpoint
 *     (GET /admin/overview, /admin/overview/trend, /admin/overview/health,
 *     /admin/audit). Nothing is fabricated, sampled or guessed client-side.
 *   - loading  → skeletons (never a fabricated 0);
 *   - zero     → shown as a real zero (that IS data — e.g. an all-zero trend
 *     is a flat chart with an explicit note, NOT a hidden/empty state);
 *   - unavailable → an honest «پیکربندی نشده» (e.g. Redis without REDIS_HOST)
 *     — NEVER a guessed HEALTHY;
 *   - error    → the truthful error + retry, scoped to ITS section: one
 *     failing layer never blanks the whole dashboard.
 *
 * HIERARCHY (top → bottom): KPI cards → Attention Center → daily Trend →
 * Platform Health → Recent Activity (the immutable audit trail).
 *
 * ROUTING: the Attention Center links ONLY to pages that really exist
 * (/admin/verifications, /admin/support). Pending refills have NO admin
 * page in this repo (the pharmacist workspace owns that queue) — showing
 * the count without a link is the honest choice; a dead link would be a lie.
 */
const RANGES = [
  { key: "7", label: "۷ روز گذشته", days: 7 },
  { key: "30", label: "۳۰ روز گذشته", days: 30 },
  { key: "90", label: "۹۰ روز گذشته", days: 90 },
];

const SERIES = [
  { key: "user_registrations", label: "ثبت‌نام کاربران" },
  { key: "prescriptions", label: "نسخه‌ها" },
  { key: "refills", label: "درخواست‌های تمدید" },
  { key: "support_tickets", label: "تیکت‌های پشتیبانی" },
  { key: "content_interactions", label: "تعامل‌های محتوا" },
  { key: "connections", label: "اتصالات مراقبتی" },
];

/**
 * Truthful number formatting: a real number renders in fa-IR digits; a layer
 * that ERRORED (value undefined, not loading) renders an honest «—» — never
 * a fabricated 0 and never a crash that would blank the whole dashboard.
 */
const fa = (n) => (typeof n === "number" ? n.toLocaleString("fa-IR") : "—");
const jalaliDay = (day) =>
  new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(
    new Date(`${day}T00:00:00Z`),
  );
const jalaliStamp = (iso) =>
  new Intl.DateTimeFormat("fa-IR", { dateStyle: "short", timeStyle: "short" }).format(
    new Date(iso),
  );

function isoDaysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

function SectionError({ message, onRetry }) {
  return (
    <Alert
      severity="error"
      action={
        <Button color="inherit" size="small" onClick={onRetry}>
          تلاش مجدد
        </Button>
      }
      sx={{ mt: 2 }}
    >
      {message}
    </Alert>
  );
}

function KpiCard({ label, value, hint, loading, badge }) {
  return (
    <Card role="group" aria-label={label} sx={{ height: "100%" }}>
      <CardContent>
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1 }}>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            {loading ? <Skeleton width={72} /> : fa(value)}
          </Typography>
          {!loading && badge}
        </Stack>
        {hint ? (
          <Typography variant="caption" color="text.secondary">
            {hint}
          </Typography>
        ) : null}
      </CardContent>
    </Card>
  );
}

/**
 * The honest change badge: delta/direction are always real; the percent is
 * rendered ONLY when the backend sent one (it omits it exactly when the
 * previous window is empty — a «+∞٪» would be a fabricated number).
 */
function ChangeBadge({ change }) {
  if (!change) return null;
  const { delta, direction, percent } = change;
  if (direction === "flat") {
    return <Chip size="small" label="بدون تغییر" variant="outlined" />;
  }
  const arrow = direction === "up" ? "▲" : "▼";
  const color = direction === "up" ? "success" : "error";
  const percentText =
    typeof percent === "number" ? `${fa(Math.abs(percent))}٪` : null;
  return (
    <Tooltip
      title="مقایسه با بازهٔ معادل قبلی (هم‌طول همین بازه)"
      arrow
    >
      <Chip
        size="small"
        color={color}
        variant="outlined"
        label={`${arrow} ${fa(Math.abs(delta))}${percentText ? ` (${percentText})` : ""}`}
      />
    </Tooltip>
  );
}

/**
 * Attention Center item: a REAL pending count. `to` is set ONLY for queues
 * that have an existing admin page; the card stays a plain card otherwise
 * (routing to a non-existent page would be a lie).
 */
function AttentionItem({ label, value, loading, to }) {
  const body = (
    <>
      <Typography variant="h5" sx={{ fontWeight: 700 }}>
        {loading ? <Skeleton width={48} /> : fa(value)}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
        {label}
      </Typography>
    </>
  );
  return (
    <Card sx={{ height: "100%" }} role="group" aria-label={label}>
      {to ? (
        <ListItemButton component={RouterLink} to={to} aria-label={label}>
          {body}
        </ListItemButton>
      ) : (
        <CardContent>{body}</CardContent>
      )}
    </Card>
  );
}

/**
 * Daily trend chart — the SAME minimal inline SVG bar-chart pattern as
 * AdminAnalyticsPage (no chart library exists in this repo's deps; adding
 * one for a bar chart would be dead weight). The days/counts come verbatim
 * from the server's dense UTC-day series; the panel never recomputes them.
 */
function TrendChart({ days }) {
  const max = Math.max(...days.map((p) => p.count));
  if (max === 0) {
    return (
      <Typography variant="body2" color="text.secondary" sx={{ py: 4 }}>
        در هیچ روزی از این بازه رویدادی ثبت نشده است (صفرِ واقعی).
      </Typography>
    );
  }
  const WIDTH = 720;
  const HEIGHT = 160;
  const GAP = 4;
  const barWidth = Math.max(2, WIDTH / days.length - GAP);
  return (
    <Box
      component="svg"
      role="img"
      aria-label="روند روزانهٔ رویدادها"
      sx={{ width: "100%", height: "auto", display: "block", color: "primary.main" }}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
    >
      {days.map((point, index) => {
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
            <title>{`${jalaliDay(point.day)}: ${fa(point.count)}`}</title>
          </rect>
        );
      })}
    </Box>
  );
}

const HEALTH_STATUS = {
  HEALTHY: { label: "سالم", color: "success" },
  ATTENTION: { label: "نیازمند توجه", color: "warning" },
  UNHEALTHY: { label: "خراب", color: "error" },
  NOT_AVAILABLE: { label: "پیکربندی نشده", color: "default" },
};

function HealthStatusChip({ status }) {
  const meta = HEALTH_STATUS[status] ?? { label: status, color: "default" };
  return <Chip size="small" color={meta.color} label={meta.label} />;
}

function SectionTitle({ children, hint }) {
  return (
    <Stack
      direction="row"
      spacing={1}
      alignItems="baseline"
      justifyContent="space-between"
      sx={{ mb: 1.5 }}
    >
      <Typography variant="h6" fontWeight={700}>
        {children}
      </Typography>
      {hint ? (
        <Typography variant="caption" color="text.secondary">
          {hint}
        </Typography>
      ) : null}
    </Stack>
  );
}

export default function AdminOverviewPage() {
  const [rangeKey, setRangeKey] = useState("30");
  const [seriesKey, setSeriesKey] = useState("user_registrations");
  // Stable identity per selection: a fresh object every render would change
  // the React Query key on every render and loop refetches forever.
  const range = useMemo(
    () => ({ from: isoDaysAgo(RANGES.find((r) => r.key === rangeKey).days) }),
    [rangeKey],
  );

  const {
    data: overview,
    isPending: overviewPending,
    isError: overviewError,
    refetch: refetchOverview,
  } = useAdminOverview(range);

  const {
    data: trend,
    isPending: trendPending,
    isError: trendError,
    refetch: refetchTrend,
  } = useAdminOverviewTrend(range);

  const {
    data: health,
    isPending: healthPending,
    isError: healthError,
    refetch: refetchHealth,
  } = useAdminOverviewHealth();

  // Recent Activity = the REAL immutable audit trail (OPS-033), newest first.
  // This page only READS it — an overview never rewrites history.
  const auditParams = useMemo(() => ({ page: 1, limit: 5 }), []);
  const {
    data: audit,
    isPending: auditPending,
    isError: auditError,
    error: auditErrorDetail,
    refetch: refetchAudit,
  } = useAdminAudit(auditParams);

  const series = SERIES.find((s) => s.key === seriesKey);
  const trendSeries = trend?.series?.[seriesKey];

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
            همهٔ اعداد، نمودارها و وضعیت‌ها از پرس‌و‌جوهای واقعی پایگاه‌داده و
            بررسی‌های زندهٔ سرویس می‌آیند.
            {overview?.generated_at ? (
              <>
                {" "}
                آخرین به‌روزرسانی: {jalaliStamp(overview.generated_at)}
              </>
            ) : null}
          </Typography>
        </div>

        <TextField
          select
          size="small"
          label="بازهٔ زمانی"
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

      {overviewError && (
        <SectionError
          message="دریافت نمای کلی ناموفق بود؛ لطفاً دوباره تلاش کنید."
          onRetry={() => refetchOverview()}
        />
      )}

      {/* ── 1. KPI layer ─────────────────────────────────────────── */}
      <Grid container spacing={2} sx={{ mt: overviewError ? 2 : 0 }}>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard
            label="کل کاربران"
            value={overview?.users?.total}
            loading={overviewPending}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard
            label="کاربران فعال"
            value={overview?.users?.active}
            loading={overviewPending}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard
            label="کاربران جدید"
            value={overview?.users?.new_in_range}
            hint="در بازهٔ انتخاب‌شده، در مقایسه با بازهٔ قبلی"
            loading={overviewPending}
            badge={<ChangeBadge change={overview?.users?.change} />}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard
            label="هشدارها: درخواست‌های در انتظار تأیید"
            value={overview?.alerts?.pending_verifications}
            hint="پرونده‌های تأیید پزشک/داروخانه"
            loading={overviewPending}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard
            label="محتوای منتشرشده"
            value={overview?.content?.published}
            loading={overviewPending}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard
            label="محتوای زمان‌بندی‌شده"
            value={overview?.content?.scheduled}
            loading={overviewPending}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard
            label="تمدیدهای در انتظار"
            value={overview?.refills?.pending}
            loading={overviewPending}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard
            label="داروخانه‌های فعال"
            value={overview?.pharmacies?.active}
            loading={overviewPending}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard
            label="پزشکان فعال"
            value={overview?.doctors?.active}
            hint="حساب فعال + تأییدشده"
            loading={overviewPending}
          />
        </Grid>
      </Grid>

      {/* ── 2. Attention Center ──────────────────────────────────── */}
      <Box sx={{ mt: 4 }}>
        <SectionTitle hint="شمارش واقعی ردیف‌های در انتظار اقدام">
          نیازمند توجه
        </SectionTitle>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={3}>
            <AttentionItem
              label="تأیید پزشکان"
              value={overview?.attention?.pending_doctor_verifications}
              loading={overviewPending}
              to="/admin/verifications"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <AttentionItem
              label="تأیید داروخانه‌ها"
              value={overview?.attention?.pending_pharmacy_verifications}
              loading={overviewPending}
              to="/admin/verifications"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            {/* No admin refills page exists (the pharmacist workspace owns
                that queue) — a link would be a lie, so this stays a count. */}
            <AttentionItem
              label="درخواست‌های تمدید دارو"
              value={overview?.attention?.pending_refills}
              loading={overviewPending}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <AttentionItem
              label="تیکت‌های باز پشتیبانی"
              value={overview?.attention?.pending_support_tickets}
              loading={overviewPending}
              to="/admin/support"
            />
          </Grid>
        </Grid>
      </Box>

      {/* ── 3. Daily trend ───────────────────────────────────────── */}
      <Box sx={{ mt: 4 }}>
        <SectionTitle
          hint={
            trendSeries
              ? `مجموع بازه: ${fa(trendSeries.total)}`
              : "روند روزانهٔ تجمیعی سمت سرور"
          }
        >
          روند روزانه
        </SectionTitle>
        <Card>
          <CardContent>
            <TextField
              select
              size="small"
              label="سری داده"
              value={seriesKey}
              onChange={(e) => setSeriesKey(e.target.value)}
              sx={{ minWidth: 200, mb: 2 }}
            >
              {SERIES.map((s) => (
                <MenuItem key={s.key} value={s.key}>
                  {s.label}
                </MenuItem>
              ))}
            </TextField>
            {trendError ? (
              <SectionError
                message="دریافت روند روزانه ناموفق بود؛ لطفاً دوباره تلاش کنید."
                onRetry={() => refetchTrend()}
              />
            ) : trendPending ? (
              <Skeleton variant="rectangular" height={160} />
            ) : trendSeries ? (
              <TrendChart days={trendSeries.days} />
            ) : null}
          </CardContent>
        </Card>
      </Box>

      {/* ── 4. Platform Health ───────────────────────────────────── */}
      <Box sx={{ mt: 4 }}>
        <SectionTitle hint="هر وضعیت از یک بررسی واقعی سمت سرور می‌آید">
          سلامت پلتفرم
        </SectionTitle>
        {healthError ? (
          <SectionError
            message="دریافت وضعیت سلامت ناموفق بود؛ لطفاً دوباره تلاش کنید."
            onRetry={() => refetchHealth()}
          />
        ) : (
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={4}>
              <Card sx={{ height: "100%" }} role="group" aria-label="سلامت سرویس API">
                <CardContent>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="subtitle1">سرویس API</Typography>
                    {healthPending ? <Skeleton width={64} /> : <HealthStatusChip status={health?.checks?.api?.status} />}
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    پاسخ‌گویی همین سرویس به این درخواست.
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <Card sx={{ height: "100%" }} role="group" aria-label="سلامت پایگاه‌داده">
                <CardContent>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="subtitle1">پایگاه‌داده</Typography>
                    {healthPending ? (
                      <Skeleton width={64} />
                    ) : (
                      <HealthStatusChip status={health?.checks?.database?.status} />
                    )}
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    {health?.checks?.database?.latency_ms !== undefined
                      ? `پینگ واقعی: ${fa(health.checks.database.latency_ms)} میلی‌ثانیه`
                      : health?.checks?.database?.error ?? "بررسی زندهٔ SELECT 1"}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <Card sx={{ height: "100%" }} role="group" aria-label="سلامت Redis">
                <CardContent>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="subtitle1">Redis</Typography>
                    {healthPending ? (
                      <Skeleton width={64} />
                    ) : (
                      <HealthStatusChip status={health?.checks?.redis?.status} />
                    )}
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    {health?.checks?.redis?.latency_ms !== undefined
                      ? `پینگ واقعی: ${fa(health.checks.redis.latency_ms)} میلی‌ثانیه`
                      : health?.checks?.redis?.reason ??
                        health?.checks?.redis?.error ??
                        "بررسی PING واقعی"}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <Card sx={{ height: "100%" }} role="group" aria-label="سلامت کارهای پس‌زمینه">
                <CardContent>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="subtitle1">کارهای پس‌زمینه</Typography>
                    {healthPending ? (
                      <Skeleton width={64} />
                    ) : (
                      <HealthStatusChip status={health?.checks?.background_jobs?.status} />
                    )}
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    {health?.checks?.background_jobs?.queues?.length
                      ? health.checks.background_jobs.queues
                          .map(
                            (q) =>
                              `${q.name}: ${fa(q.failed)} ناموفق / ${fa(q.waiting)} در انتظار`,
                          )
                          .join(" • ")
                      : health?.checks?.background_jobs?.reason ??
                        health?.checks?.background_jobs?.error ??
                        "شمارش واقعی کارهای صف"}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <Card sx={{ height: "100%" }} role="group" aria-label="سلامت اعلان‌ها">
                <CardContent>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="subtitle1">اعلان‌ها (۲۴ ساعت گذشته)</Typography>
                    {healthPending ? (
                      <Skeleton width={64} />
                    ) : (
                      <HealthStatusChip status={health?.checks?.notifications?.status} />
                    )}
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    {health?.checks?.notifications?.total !== undefined
                      ? `${fa(health.checks.notifications.total)} تلاش • ${fa(
                          health.checks.notifications.failed,
                        )} ناموفق • ${fa(health.checks.notifications.dead_lettered)} مرده`
                      : health?.checks?.notifications?.error ??
                        "شمارش واقعی تلاش‌های اعلان"}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )}
      </Box>

      {/* ── 5. Recent Activity (immutable audit trail) ────────────── */}
      <Box sx={{ mt: 4, mb: 2 }}>
        <SectionTitle hint="از گزارش تغییرناپذیر ممیزی">
          فعالیت‌های اخیر
        </SectionTitle>
        <Card>
          {auditError ? (
            <SectionError
              message={
                auditErrorDetail?.response?.status === 403
                  ? "دسترسی لازم برای مشاهدهٔ رخدادها را ندارید."
                  : "دریافت رخدادهای اخیر ناموفق بود؛ لطفاً دوباره تلاش کنید."
              }
              onRetry={() => refetchAudit()}
            />
          ) : auditPending ? (
            <CardContent>
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} height={32} sx={{ mb: 1 }} />
              ))}
            </CardContent>
          ) : audit?.items?.length ? (
            <>
              {audit.items.map((row, index) => (
                <Box key={row.id}>
                  {index > 0 && <Divider />}
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    justifyContent="space-between"
                    alignItems={{ sm: "center" }}
                    spacing={1}
                    sx={{ px: 2, py: 1.25 }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center">
                      {/* null result = «no result recorded» (e.g. read-only
                          audit.read events) — rendering it as ناموفق would be
                          a lie, so the chip appears only for a real result. */}
                      {row.result ? (
                        <Chip
                          size="small"
                          color={row.result === "success" ? "success" : "default"}
                          variant="outlined"
                          label={row.result === "success" ? "موفق" : "ناموفق"}
                        />
                      ) : null}
                      <Typography variant="body2" dir="ltr">
                        {row.action}
                      </Typography>
                    </Stack>
                    <Typography variant="caption" color="text.secondary">
                      {jalaliStamp(row.created_at)}
                    </Typography>
                  </Stack>
                </Box>
              ))}
              <Divider />
              <Box sx={{ px: 2, py: 1.25 }}>
                <Link component={RouterLink} to="/admin/audit" variant="body2">
                  مشاهدهٔ همهٔ رخدادها در مرکز ممیزی
                </Link>
              </Box>
            </>
          ) : (
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                هنوز رخدادی در گزارش ممیزی ثبت نشده است.
              </Typography>
            </CardContent>
          )}
        </Card>
      </Box>
    </Box>
  );
}
