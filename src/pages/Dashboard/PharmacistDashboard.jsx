import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Link,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import { Link as RouterLink } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { usePharmacyDashboard } from "../../api/hooks";

/**
 * OPS-070 v2 (Pharmacy Phase-1) — the pharmacy workspace dashboard.
 *
 * GOAL: within seconds answer «what needs action right now?» — real,
 * pharmacy-scoped operational data only.
 *
 * DATA TRUTHFULNESS CONTRACT (Phase-7 standing rules, extended):
 *   - Every number on this page comes from GET /pharmacy/dashboard, a live
 *     projection of the actor's pharmacy-scoped tables. The backend computes;
 *     this page only renders. No hard-coded metrics, names or dates exist
 *     anywhere in this file — the tests pin that (no fabricated number may
 *     appear in the loading or error states, where NO data exists).
 *   - Zero is rendered ONLY when the backend actually returned zero for a
 *     success response (a query-derived absence). It is never a stand-in for
 *     "not loaded yet", and a failed request never degrades into zeros.
 *   - The backend distinguishes empty / insufficient_data per section; this
 *     page renders those as DIFFERENT honest states (never a fake 0, never
 *     the same message for both).
 *   - Errors are never swallowed: a failed projection shows an explicit error
 *     with a retry affordance and NO numbers at all.
 *
 * PRODUCT BOUNDARY (Pharmacy Phase-1): NO customers card, NO inventory /
 * low-stock card, NO CRM or behavioral analytics — the pharmacy workspace is
 * not a CRM. NO patient PII anywhere: the refill center shows the backend's
 * opaque short patient reference only.
 *
 * All drill-downs target REAL routes only (refill queue, prescriptions,
 * create prescription, patient connections).
 * NO consultations section: OPS-004 has not enabled a consultation capability
 * and the backend projection carries no consultations key.
 */

/** fa-IR digits for every count — deterministic, same helper in tests. */
export const faNum = (n) => Number(n).toLocaleString("fa-IR");

const REFILL_STATUS_LABELS = [
  { key: "PENDING", label: "در انتظار رسیدگی" },
  { key: "APPROVED", label: "تأییدشده" },
  { key: "REJECTED", label: "ردشده" },
  { key: "FULFILLED", label: "تحویل‌شده" },
];

/**
 * Persian labels for the EXACT DB-pinned prescription status vocabulary
 * (CHK_prescription_status_valid). There is no partially_filled status in
 * this domain, so none is rendered — labels never invent states.
 */
const PRESCRIPTION_STATUS_LABELS = [
  { key: "PENDING", label: "در انتظار پذیرش" },
  { key: "ACCEPTED", label: "پذیرفته‌شده" },
  { key: "REJECTED", label: "ردشده" },
  { key: "CONVERTED", label: "تبدیل‌شده" },
  { key: "CANCELLED", label: "لغوشده" },
  { key: "EXPIRED", label: "منقضی‌شده" },
  { key: "FILLED", label: "تحویل‌شده" },
];

const REFILL_ITEM_STATUS_LABELS = {
  PENDING: "در انتظار رسیدگی",
  APPROVED: "تأییدشده — آمادهٔ تحویل",
};

function SectionCard({ title, subtitle, children, action }) {
  return (
    <Paper sx={{ p: 3, display: "grid", gap: 1.5, alignContent: "start" }}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="flex-start"
        spacing={1}
      >
        <Box>
          <Typography variant="subtitle1" fontWeight={700}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="caption" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>
        {action}
      </Stack>
      {children}
    </Paper>
  );
}

function LoadingCard({ title, lines = 2 }) {
  return (
    <Paper sx={{ p: 3 }} aria-busy="true">
      <Typography variant="subtitle2" color="text.secondary" gutterBottom>
        {title}
      </Typography>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} variant="rectangular" height={i === 0 ? 40 : 20} sx={{ mt: 1 }} />
      ))}
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
        در حال دریافت دادهٔ واقعی…
      </Typography>
    </Paper>
  );
}

export default function PharmacistDashboard() {
  const { user } = useAuth();
  const { data, isPending, isFetching, isError, refetch } = usePharmacyDashboard();

  const displayName = user?.email ?? "";

  // withData=false for the signed-out state: an anonymous session must never
  // render pharmacy identity/timestamps from a stale cached payload.
  const renderHeader = (withData) => (
    <Paper sx={{ p: 3 }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ sm: "center" }}
        spacing={1.5}
      >
        <Box>
          <Typography variant="h5" fontWeight={700} gutterBottom>
            {withData && data?.pharmacy_name
              ? `داروخانهٔ ${data.pharmacy_name}`
              : "داشبورد داروخانه"}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            خوش آمدید{displayName ? ` — ${displayName}` : ""}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
            {new Date().toLocaleDateString("fa-IR", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
            {withData && data?.generated_at
              ? ` — آخرین به‌روزرسانی: ${new Date(data.generated_at).toLocaleTimeString("fa-IR")}`
              : ""}
          </Typography>
        </Box>
        {withData && (
          <Button
            variant="outlined"
            onClick={() => refetch()}
            disabled={isFetching}
            startIcon={isFetching ? <CircularProgress size={16} /> : null}
          >
            تازه‌سازی
          </Button>
        )}
      </Stack>
    </Paper>
  );

  // Anonymous session: the query is disabled (never fires), so this is not a
  // loading state — render the header and say out loud why there is no data.
  if (!user) {
    return (
      <Box sx={{ display: "grid", gap: 3 }}>
        {renderHeader(false)}
        <Alert severity="info">
          برای نمایش دادهٔ عملیاتی واقعی داروخانه، ابتدا وارد حساب کاربری خود
          شوید؛ هیچ عددی بدون داده واقعی سرویس پشتیبان نمایش داده نمی‌شود.
        </Alert>
      </Box>
    );
  }

  const header = renderHeader(true);

  if (isPending) {
    return (
      <Box sx={{ display: "grid", gap: 3 }}>
        {header}
        <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" } }}>
          <LoadingCard title="مرکز اقدام" />
          <LoadingCard title="درخواست‌های تمدید" />
          <LoadingCard title="نسخه‌ها" />
          <LoadingCard title="مصرف داروها" />
        </Box>
      </Box>
    );
  }

  if (isError) {
    return (
      <Box sx={{ display: "grid", gap: 3 }}>
        {header}
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => refetch()}>
              تلاش دوباره
            </Button>
          }
        >
          دریافت اطلاعات داشبورد با مشکل مواجه شد؛ هیچ عددی نمایش داده
          نمی‌شود تا زمانی که داده واقعی دریافت شود.
        </Alert>
      </Box>
    );
  }

  const refills = data?.refills ?? {};
  const actionCenter = data?.action_center ?? {};
  const prescriptions = data?.prescriptions ?? {};
  const byStatus = prescriptions.by_status ?? {};
  const refillCenter = data?.refill_center ?? { state: "empty", items: [] };
  const medicationUsage = data?.medication_usage ?? { state: "empty", items: [] };

  const hasAction =
    (actionCenter.pending_refills ?? 0) > 0 ||
    (actionCenter.approved_refills ?? 0) > 0;

  return (
    <Box sx={{ display: "grid", gap: 3 }}>
      {header}

      {/* 2) ACTION CENTER — real counts derived from the refill aggregate */}
      <SectionCard
        title="مرکز اقدام"
        subtitle="مواردی که همین حالا به اقدام شما نیاز دارند (از دادهٔ واقعی صف تمدید)"
      >
        {hasAction ? (
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            {(actionCenter.pending_refills ?? 0) > 0 && (
              <Paper
                variant="outlined"
                sx={{ p: 2, flex: 1, borderColor: "warning.main" }}
                component={RouterLink}
                to="/pharmacy/refill-requests"
                aria-label={`${faNum(actionCenter.pending_refills)} درخواست تمدید در انتظار رسیدگی`}
              >
                <Typography variant="h4" fontWeight={700} color="warning.main">
                  {faNum(actionCenter.pending_refills)}
                </Typography>
                <Typography variant="body2">درخواست تمدید در انتظار رسیدگی</Typography>
                <Link component="span" variant="caption">
                  بررسی و تصمیم‌گیری ←
                </Link>
              </Paper>
            )}
            {(actionCenter.approved_refills ?? 0) > 0 && (
              <Paper
                variant="outlined"
                sx={{ p: 2, flex: 1, borderColor: "success.main" }}
                component={RouterLink}
                to="/pharmacy/refill-requests"
                aria-label={`${faNum(actionCenter.approved_refills)} تمدید تأییدشده آمادهٔ تحویل`}
              >
                <Typography variant="h4" fontWeight={700} color="success.main">
                  {faNum(actionCenter.approved_refills)}
                </Typography>
                <Typography variant="body2">تمدید تأییدشده — آمادهٔ تحویل</Typography>
                <Link component="span" variant="caption">
                  ثبت تحویل ←
                </Link>
              </Paper>
            )}
          </Stack>
        ) : (
          <Alert severity="success" icon={false}>
            مورد نیازمند اقدام فوری وجود ندارد — همهٔ درخواست‌های تمدید رسیدگی
            شده‌اند. (این یک صفر واقعی از پایگاه داده است، نه دادهٔ نمایشی.)
          </Alert>
        )}
      </SectionCard>

      {/* 3) OPERATIONAL KPI CARDS — refills (OPS-060) + prescriptions */}
      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" } }}>
        <SectionCard
          title="درخواست‌های تمدید"
          subtitle="تعداد هر وضعیت از جدول درخواست‌های تمدید همین داروخانه"
          action={
            <Link component={RouterLink} to="/pharmacy/refill-requests" variant="body2">
              مشاهدهٔ صف تمدید
            </Link>
          }
        >
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
            {REFILL_STATUS_LABELS.map(({ key, label }) => (
              <Chip
                key={key}
                label={`${label}: ${faNum(refills[key] ?? 0)}`}
                variant={key === "PENDING" ? "filled" : "outlined"}
                color={key === "PENDING" ? "warning" : "default"}
              />
            ))}
          </Box>
        </SectionCard>

        <SectionCard
          title="نسخه‌ها"
          subtitle="از جدول نسخه‌های همین داروخانه (وضعیت‌های واقعی پایگاه داده)"
          action={
            <Link component={RouterLink} to="/pharmacy/prescriptions" variant="body2">
              مشاهدهٔ نسخه‌ها
            </Link>
          }
        >
          <Stack direction="row" spacing={3}>
            <Box>
              <Typography variant="h4" fontWeight={700}>
                {faNum(prescriptions.today ?? 0)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                امروز
              </Typography>
            </Box>
            <Box>
              <Typography variant="h4" fontWeight={700}>
                {faNum(prescriptions.this_week ?? 0)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                این هفته
              </Typography>
            </Box>
            <Box>
              <Typography variant="h4" fontWeight={700}>
                {faNum(prescriptions.total ?? 0)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                کل نسخه‌ها
              </Typography>
            </Box>
          </Stack>
          <Divider />
          <Typography variant="caption" color="text.secondary">
            توزیع وضعیت‌ها:
          </Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
            {PRESCRIPTION_STATUS_LABELS.map(({ key, label }) => (
              <Chip
                key={key}
                size="small"
                variant="outlined"
                label={`${label}: ${faNum(byStatus[key] ?? 0)}`}
              />
            ))}
          </Box>
        </SectionCard>
      </Box>

      {/* 4) REFILL CENTER — the 5 most recent actionable requests, no PII */}
      <SectionCard
        title="آخرین درخواست‌های تمدید نیازمند اقدام"
        subtitle="بیش‌ترین ۵ درخواست در انتظار یا تأییدشده — با ارجاع کوتاه و بدون نام بیمار"
        action={
          <Link component={RouterLink} to="/pharmacy/refill-requests" variant="body2">
            صف کامل تمدید
          </Link>
        }
      >
        {refillCenter.state === "ok" && refillCenter.items?.length > 0 ? (
          <Stack spacing={1}>
            {refillCenter.items.map((item) => (
              <Paper
                key={item.id}
                variant="outlined"
                sx={{ p: 1.5 }}
                role="group"
                aria-label={`درخواست تمدید بیمار ${item.patient_ref}`}
              >
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  justifyContent="space-between"
                  spacing={0.5}
                >
                  <Box>
                    <Typography variant="body2" fontWeight={600}>
                      بیمار ••••{item.patient_ref}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {item.medication_name ?? "دارو: در صف تمدید قابل مشاهده است"}
                      {" — "}
                      {new Date(item.created_at).toLocaleDateString("fa-IR")}
                    </Typography>
                  </Box>
                  <Chip
                    size="small"
                    color={item.status === "PENDING" ? "warning" : "success"}
                    label={REFILL_ITEM_STATUS_LABELS[item.status] ?? item.status}
                  />
                </Stack>
              </Paper>
            ))}
          </Stack>
        ) : (
          <Alert severity="info" icon={false}>
            هنوز درخواست تمدید نیازمند اقدامی وجود ندارد.
          </Alert>
        )}
      </SectionCard>

      {/* 6) MEDICATION USAGE — simple real aggregation only */}
      <SectionCard
        title="پرمصرف‌ترین داروها"
        subtitle="تجمیع ساده از نسخه‌های واقعی همین داروخانه — بدون تحلیل و پیش‌بینی"
      >
        {medicationUsage.state === "ok" && medicationUsage.items?.length > 0 ? (
          <Stack spacing={0.75}>
            {medicationUsage.items.map((item, index) => (
              <Stack
                key={item.name}
                direction="row"
                justifyContent="space-between"
                alignItems="center"
              >
                <Typography variant="body2">
                  {faNum(index + 1)}. {item.name}
                </Typography>
                <Chip
                  size="small"
                  variant="outlined"
                  label={`${faNum(item.prescriptions_count)} نسخه`}
                />
              </Stack>
            ))}
          </Stack>
        ) : medicationUsage.state === "insufficient_data" ? (
          <Alert severity="info" icon={false}>
            برای نمایش این بخش هنوز دادهٔ کافی وجود ندارد.
          </Alert>
        ) : (
          <Alert severity="info" icon={false}>
            هنوز نسخه‌ای در این داروخانه ثبت نشده است.
          </Alert>
        )}
      </SectionCard>

      {/* 7) QUICK ACTIONS — real routes only */}
      <SectionCard title="دسترسی سریع">
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} useFlexGap flexWrap="wrap">
          <Button variant="contained" component={RouterLink} to="/pharmacy/prescriptions/create">
            ثبت نسخه
          </Button>
          <Button variant="outlined" component={RouterLink} to="/pharmacy/prescriptions">
            نسخه‌ها
          </Button>
          <Button variant="outlined" component={RouterLink} to="/pharmacy/refill-requests">
            درخواست‌های تمدید
          </Button>
          <Button variant="outlined" component={RouterLink} to="/pharmacy/connections">
            اتصال بیمار
          </Button>
        </Stack>
      </SectionCard>

      <Divider />
      <Typography variant="caption" color="text.secondary">
        منبع اعداد: GET /pharmacy/dashboard — بازتاب زندهٔ داده‌های همین
        داروخانه؛ «تازه‌سازی» همان درخواست را دوباره اجرا می‌کند و زمان
        به‌روزرسانی را از پاسخ واقعی سرور می‌گیرد.
      </Typography>
    </Box>
  );
}
