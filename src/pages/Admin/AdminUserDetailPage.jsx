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

import { useAdminUser, useAdminUserHealth } from "../../api/hooks";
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

export default function AdminUserDetailPage({ userId }) {
  const { data, isPending, isError, error } = useAdminUser(userId);
  const canViewHealth = usePermission("users.health.read");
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
              label="نام پروفایل"
              value={
                data?.profile?.first_name
                  ? `${data.profile.first_name} ${data.profile.last_name ?? ""}`.trim()
                  : "—"
              }
            />
            {data?.profile?.profile_type === "doctor" && (
              <Field
                label="وضعیت تأیید پزشک"
                value={data?.profile?.verification_status}
              />
            )}
            <Field label="تاریخ ایجاد" value={data?.created_at} />
            <Field label="آخرین ورود" value={data?.last_login} />
            {!data?.viewer?.can_read_pii && (
              <Typography variant="caption" color="text.secondary">
                اطلاعات تماس توسط سرور پوشانده شده است (مجوز users.pii.read ندارید).
              </Typography>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 1 && canViewHealth && <HealthTab userId={userId} />}
    </Box>
  );
}
