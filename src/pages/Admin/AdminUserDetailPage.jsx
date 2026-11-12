import ProfessionalActivityControl from "./ProfessionalActivityControl";
import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Skeleton,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";

import {
  useAdminUser,
  useAdminUserAudit,
  useAdminUserHealth,
  useIssueTemporaryPassword,
  useRequestUserPasswordReset,
} from "../../api/hooks";
import { usePermission } from "../../auth/access";

/**
 * OPS-032 — Admin User 360 (the highest-privacy-risk surface).
 *
 *   حساب tab   → useAdminUser (users.read): identity/account/profile facts.
 *                PII is exactly what the server sent (masked without
 *                users.pii.read — never unmasked client-side).
 *   سلامت tab  → rendered ONLY for holders of users.health.read, loaded
 *                LAZILY and only after an explicit access_reason is
 *                submitted. States are fully distinguishable:
 *                  400 MISSING_ACCESS_REASON  → "دلیل الزامی است"
 *                  403 HEALTH_ACCESS_DENIED   → denied + policy reason_code
 *                  200 empty arrays           → truthful "ثبت نشده"
 *                A denied view NEVER renders a clinical placeholder.
 */
const faRole = {
  // SUPER-ADMIN FOUNDATION — truthful label for the new real role.
  super_admin: "مدیر ارشد",
  admin: "مدیر",
  support: "پشتیبان",
  pharmacist: "داروساز",
  doctor: "پزشک",
  patient: "بیمار",
  caregiver: "مراقب",
};

function Field({ label, value }) {
  return (
    <Box sx={{ py: 1 }}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body1" dir="auto">
        {value ?? "—"}
      </Typography>
    </Box>
  );
}

function accountName(data) {
  const parts = [data?.first_name, data?.last_name].filter((part) => typeof part === "string" && part);
  if (parts.length) return parts.join(" ");
  if (data?.first_name?.state === "NOT_AVAILABLE") return "NOT_AVAILABLE";
  return "—";
}

function organizationSummary(orgs) {
  if (!orgs || orgs.state === "NOT_AVAILABLE") return "NOT_AVAILABLE";
  const items = Array.isArray(orgs.items) ? orgs.items : [];
  if (items.length === 0) return "عضویت سازمانی ثبت نشده است";
  return items
    .map((item) => item.name?.state === "NOT_AVAILABLE" ? "NOT_AVAILABLE" : (item.name || item.organization_id))
    .join("، ");
}

function permissionSummary(value) {
  if (!value || value.state === "NOT_AVAILABLE") return "NOT_AVAILABLE";
  if (Array.isArray(value)) return value.length ? `${value.length} مجوز` : "بدون مجوز";
  return "NOT_AVAILABLE";
}

function countOrUnavailable(value) {
  if (typeof value === "number") return String(value);
  if (value?.state) return value.state;
  return "NOT_AVAILABLE";
}

function timestampOrUnavailable(value) {
  if (typeof value === "string" && value) return value;
  if (value === null) return "ثبت نشده";
  if (value?.state) return value.state;
  return "NOT_AVAILABLE";
}

function HealthSection({ title, items, renderRow }) {
  return (
    <Card sx={{ mb: 2 }}>
      <CardContent>
        <Typography variant="subtitle1" fontWeight={700} gutterBottom>
          {title}
        </Typography>
        {items.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            موردی ثبت نشده است.
          </Typography>
        ) : (
          items.map((item, index) => (
            <Box key={item[Object.keys(item)[0]] ?? index} sx={{ py: 0.5 }}>
              {renderRow(item)}
            </Box>
          ))
        )}
      </CardContent>
    </Card>
  );
}

function HealthTab({ userId }) {
  const [reason, setReason] = useState("");
  const [submittedReason, setSubmittedReason] = useState("");

  const { data, isPending, isError, error } = useAdminUserHealth(userId, submittedReason);

  if (isPending && submittedReason) {
    return <Skeleton height={120} aria-label="در حال دریافت بخش سلامت" />;
  }

  if (isError) {
    if (error?.code === "MISSING_ACCESS_REASON") {
      return (
        <Alert severity="warning" sx={{ mt: 2 }}>
          دلیل دسترسی الزامی است؛ لطفاً دلیل مشاهده را وارد کنید.
        </Alert>
      );
    }
    if (error?.code === "HEALTH_ACCESS_DENIED") {
      return (
        <Alert severity="error" sx={{ mt: 2 }}>
          <Typography fontWeight={700}>دسترسی به دادهٔ سلامت این کاربر مجاز نیست.</Typography>
          <Typography variant="body2">
            دلیل سیاست دسترسی: {error?.details?.reason_code ?? "نامشخص"}
          </Typography>
          <Typography variant="body2" sx={{ mt: 1 }}>
            این «عدم دسترسی» است، نه «فقدان داده».
          </Typography>
        </Alert>
      );
    }
    return (
      <Alert severity="error" sx={{ mt: 2 }}>
        دریافت بخش سلامت ناموفق بود؛ لطفاً دوباره تلاش کنید.
      </Alert>
    );
  }

  if (
    submittedReason &&
    data?.medication_read_policy?.mode === "WITHHELD_ADMIN_POLICY"
  ) {
    return (
      <Alert severity="info" sx={{ mt: 2 }} data-testid="health-withheld-policy">
        <Typography fontWeight={700}>
          دادهٔ سلامت قابلشناسایی برای نقشهای ادمین نمایش داده نمیشود.
        </Typography>
        <Typography variant="body2">
          این «عدم دسترسی بر اساس سیاست» است، نه «فقدان داده». تلاش شما با دلیل
          ثبت و حسابرسی شد.
        </Typography>
      </Alert>
    );
  }

  if (!submittedReason) {
    return (
      <Box component="form" sx={{ mt: 2 }} onSubmit={(e) => {
        e.preventDefault();
        setSubmittedReason(reason.trim());
      }}>
        <Alert severity="info" sx={{ mb: 2 }}>
          مشاهدهٔ دادهٔ سلامت نیازمند ثبت دلیل است و در ثبت رخدادهای حسابرسی
          می‌آید. دسترسی نهایی را سیاست دسترسی سرور تعیین می‌کند.
        </Alert>
        <TextField
          label="دلیل دسترسی (الزامی)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          fullWidth
          size="small"
        />
        <Button type="submit" variant="contained" sx={{ mt: 2 }}>
          مشاهدهٔ بخش سلامت
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ mt: 2 }}>
      <HealthSection
        title="داروها"
        items={data?.medications ?? []}
        renderRow={(m) => (
          <Typography variant="body2">
            {m.custom_name ?? m.medication_id} — {m.condition_state}
          </Typography>
        )}
      />
      <HealthSection
        title="نسخه‌ها"
        items={data?.prescriptions ?? []}
        renderRow={(p) => (
          <Typography variant="body2">
            {p.prescription_id} — {p.status}
          </Typography>
        )}
      />
      <HealthSection
        title="اندازه‌گیری‌ها"
        items={data?.measurements ?? []}
        renderRow={(m) => (
          <Typography variant="body2">
            {m.measurement_definition_id} — {m.recorded_at}
          </Typography>
        )}
      />
    </Box>
  );
}

function AuditTab({ userId, enabled }) {
  const audit = useAdminUserAudit(userId, enabled);
  if (!enabled) {
    return <Alert severity="info">NOT_AVAILABLE — مجوز audit.read برای تاریخچهٔ این حساب لازم است.</Alert>;
  }
  if (audit.isPending) return <Skeleton height={120} />;
  if (audit.isError) {
    return <Alert severity="error">دریافت تاریخچه از سرور ناموفق بود. ردیف ساختگی نشان داده نمی‌شود.</Alert>;
  }
  const rows = Array.isArray(audit.data?.items)
    ? audit.data.items
    : Array.isArray(audit.data?.logs)
      ? audit.data.logs
      : Array.isArray(audit.data)
        ? audit.data
        : [];
  if (rows.length === 0) {
    return <Typography color="text.secondary">رویداد audit برای این حساب ثبت نشده است.</Typography>;
  }
  return (
    <Box>
      {rows.map((row) => (
        <Typography key={row.id ?? `${row.action}-${row.created_at}`} variant="body2" sx={{ py: 0.5 }}>
          {row.action} — {row.result ?? "—"} — {row.created_at ?? ""}
        </Typography>
      ))}
      <Typography variant="caption" color="text.secondary">
        تاریخچه فقط خواندنی است و از همین صفحه قابل ویرایش نیست.
      </Typography>
    </Box>
  );
}

function AccessActions({ userId }) {
  const canManage = usePermission("users.manage");
  const reset = useRequestUserPasswordReset();
  const temporary = useIssueTemporaryPassword();
  const [notice, setNotice] = useState(null);
  const [once, setOnce] = useState(null);

  if (!canManage) {
    return <Alert severity="info">NOT_AVAILABLE — بازنشانی رمز نیازمند مجوز users.manage است.</Alert>;
  }

  const requestReset = async () => {
    setNotice(null);
    setOnce(null);
    try {
      const result = await reset.mutateAsync(userId);
      const email = result?.data?.password_reset?.email;
      const smtpAccepted = email?.accepted === true && email?.transport === "smtp";
      setNotice(
        smtpAccepted
          ? "سرور ایمیل بازنشانی را برای ارسال SMTP پذیرفت. این به معنی رسیدن به صندوق ورودی نیست."
          : "درخواست ثبت شد اما ایمیل تحویل داده نشد. کد بازنشانی در پاسخ نیست.",
      );
    } catch {
      setNotice("بازنشانی رمز ناموفق بود.");
    }
  };

  const issueOnce = async () => {
    setNotice(null);
    try {
      const result = await temporary.mutateAsync(userId);
      const password = result?.data?.temporary_password;
      if (!password) {
        setNotice("سرور رمز موقت برنگرداند. هیچ رمزی نمایش داده نمی‌شود.");
        return;
      }
      setOnce(password);
    } catch {
      setNotice("صدور رمز موقت ناموفق بود.");
    }
  };

  return (
    <Box sx={{ mt: 2 }}>
      <Button variant="outlined" onClick={requestReset} disabled={reset.isPending}>
        درخواست بازنشانی رمز
      </Button>
      <Button sx={{ ml: 1 }} color="warning" variant="outlined" onClick={issueOnce} disabled={temporary.isPending}>
        صدور رمز موقت (یک‌بار)
      </Button>
      {notice && (
        <Alert severity="info" sx={{ mt: 1 }}>
          {notice}
        </Alert>
      )}
      {once && (
        <Alert severity="warning" sx={{ mt: 1 }}>
          رمز موقت فقط همین یک‌بار نمایش داده می‌شود و در audit ذخیره نشده است: {once}
        </Alert>
      )}
    </Box>
  );
}

export default function AdminUserDetailPage({ userId }) {
  const { data, isPending, isError, error } = useAdminUser(userId);
  const canViewHealth = usePermission("users.health.read");
  const canReadAudit = usePermission("audit.read");
  const [tab, setTab] = useState(0);

  if (isPending) {
    return (
      <Box sx={{ maxWidth: 720 }}>
        <Skeleton height={48} />
        <Skeleton height={32} />
        <Skeleton height={200} />
      </Box>
    );
  }

  if (isError) {
    if (error?.status === 410 || error?.code === "USER_ERASED") {
      return (
        <Alert severity="warning" sx={{ mt: 2 }}>
          این حساب برای همیشه حذف شده است (۴۱۰ — حساب پاک‌شده).
        </Alert>
      );
    }
    return (
      <Alert
        severity="error"
        sx={{ mt: 2 }}
        action={
          <Button color="inherit" size="small" onClick={() => window.location.reload()}>
            تلاش مجدد
          </Button>
        }
      >
        دریافت پروفایل کاربر ناموفق بود.
      </Alert>
    );
  }

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 1 }}>
        <Typography variant="h5" fontWeight={700}>
          پروندهٔ کاربر
        </Typography>
        <Chip label={faRole[data?.role] ?? data?.role} size="small" />
        <Chip
          label={data?.status === "active" ? "فعال" : "معلق"}
          size="small"
          color={data?.status === "active" ? "success" : "warning"}
        />
      </Box>

      <Tabs value={tab} onChange={(e, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="حساب" />
        <Tab label="امنیت" />
        <Tab label="تاریخچه" />
        <Tab label="سلامت" disabled={!canViewHealth} />
      </Tabs>

      {tab === 0 && (
        <Card sx={{ maxWidth: 720 }}>
          <CardContent>
            <Field label="ایمیل" value={data?.email} />
            <Field label="شماره تماس" value={data?.phone_number} />
            <Field label="نقش" value={faRole[data?.role] ?? data?.role} />
            <Field label="وضعیت حساب" value={data?.status} />
            <Field
              label="نام حساب"
              value={accountName(data)}
            />
            <Field
              label="نام پروفایل"
              value={
                data?.profile?.first_name
                  ? `${data.profile.first_name} ${data.profile.last_name ?? ""}`.trim()
                  : "—"
              }
            />
            <Field label="سازمان" value={organizationSummary(data?.organizations)} />
            <Field label="مجوز مؤثر" value={permissionSummary(data?.access?.effective_permissions)} />
            {data?.profile?.profile_type === "doctor" && (
              <Field
                label="وضعیت تأیید پزشک"
                value={data?.profile?.verification_status}
              />
            )}
            <Field label="تاریخ ایجاد" value={data?.created_at} />
            <Field label="آخرین ورود" value={data?.last_login} />
            <Field
              label="کد ملی"
              value={data?.capabilities?.national_id ?? "NOT_AVAILABLE"}
            />
            {!data?.viewer?.can_read_pii && (
              <Typography variant="caption" color="text.secondary">
                اطلاعات تماس توسط سرور پوشانده شده است (مجوز users.pii.read ندارید).
              </Typography>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 1 && (
        <Card sx={{ maxWidth: 720 }}>
          <CardContent>
            <Field label="MFA" value={data?.capabilities?.mfa ?? "NOT_AVAILABLE"} />
            <Field
              label="قفل برنامه"
              value={
                data?.app_lock?.state === "NOT_AVAILABLE"
                  ? "NOT_AVAILABLE"
                  : data?.app_lock?.configured === false
                    ? "ثبت نشده"
                    : data?.app_lock?.pin_enabled
                      ? "PIN فعال"
                      : data?.app_lock
                        ? "PIN غیرفعال"
                        : "NOT_AVAILABLE"
              }
            />
            <Field
              label="ورودهای ناموفق"
              value={countOrUnavailable(data?.failed_login_count)}
            />
            <Field
              label="آخرین تغییر رمز"
              value={timestampOrUnavailable(data?.password_changed_at)}
            />
            <Field
              label="نشست‌های فعال"
              value={
                data?.sessions?.state === "NOT_AVAILABLE" || !data?.sessions
                  ? "NOT_AVAILABLE"
                  : String(data.sessions.active_count)
              }
            />
            <AccessActions userId={userId} />
        <ProfessionalActivityControl key={userId} userId={userId} />
          </CardContent>
        </Card>
      )}

      {tab === 2 && <AuditTab userId={userId} enabled={canReadAudit} />}

      {tab === 3 && canViewHealth && <HealthTab userId={userId} />}
    </Box>
  );
}
