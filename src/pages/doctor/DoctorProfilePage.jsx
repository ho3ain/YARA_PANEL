import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  useDoctorProfile,
  useDoctorProfileMutation,
} from "../../api/hooks";

const VERIFICATION_LABELS = {
  PENDING: { label: "در انتظار بررسی", severity: "warning" },
  APPROVED: { label: "تأییدشده", severity: "success" },
  REJECTED: { label: "ردشده", severity: "error" },
};

/**
 * OPS-080 — the doctor's professional profile over the REAL OPS-013 surface
 * (GET/PATCH /doctor/profile/me, current-actor semantics).
 *
 * TRUTHFULNESS:
 *   - Verification state is READ-ONLY — a status chip plus the verifier's
 *     timestamp/note when present. There is no edit affordance, and the
 *     save path never carries verification fields (the backend whitelist
 *     would strip them anyway; the UI must not even pretend).
 *   - The contract carries NO specialty field (documented OPS-080
 *     mismatch). The page says so explicitly instead of rendering a fake
 *     «ثبت نشده» that implies an empty-but-writable value.
 *   - Edits cover exactly what the backend accepts: first/last name and
 *     license number. One form, explicit save, rollback on failure.
 */
export default function DoctorProfilePage() {
  const { data: profile, isPending, isError, error, refetch } = useDoctorProfile();
  const save = useDoctorProfileMutation();
  const [formError, setFormError] = useState(null);
  const [saved, setSaved] = useState(false);

  if (isPending) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
        <CircularProgress aria-label="در حال دریافت پروفایل" />
      </Box>
    );
  }

  if (isError) {
    return (
      <Box sx={{ maxWidth: 720, mx: "auto", mt: 4 }}>
        <Alert
          severity={error?.status === 404 ? "info" : "error"}
          action={
            error?.status !== 404 ? (
              <Button color="inherit" size="small" onClick={() => refetch()}>
                تلاش مجدد
              </Button>
            ) : undefined
          }
        >
          {error?.status === 404
            ? "پروفایل پزشک هنوز ساخته نشده است؛ با اولین ذخیرهٔ همین صفحه پروفایل شما ثبت می‌شود."
            : "دریافت پروفایل ناموفق بود."}
        </Alert>
      </Box>
    );
  }

  const verification = VERIFICATION_LABELS[profile?.verification_status] ?? {
    label: profile?.verification_status ?? "نامشخص",
    severity: "default",
  };

  const submit = async (e) => {
    e.preventDefault();
    setFormError(null);
    setSaved(false);
    const data = new FormData(e.currentTarget);
    const payload = {
      first_name: String(data.get("first_name") ?? "").trim(),
      last_name: String(data.get("last_name") ?? "").trim(),
      license_number: String(data.get("license_number") ?? "").trim(),
    };
    if (!payload.first_name || !payload.last_name || !payload.license_number) {
      setFormError("نام، نام خانوادگی و شماره پروانه الزامی است.");
      return;
    }
    try {
      await save.mutateAsync(payload);
      setSaved(true);
    } catch (err) {
      setFormError("ذخیرهٔ پروفایل ناموفق بود؛ لطفاً دوباره تلاش کنید.");
    }
  };

  return (
    <Box sx={{ maxWidth: 720, mx: "auto", mt: 3 }}>
      <Typography variant="h5" component="h2" gutterBottom>
        پروفایل پزشک
      </Typography>

      {formError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {formError}
        </Alert>
      )}
      {saved && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSaved(false)}>
          پروفایل با موفقیت ذخیره شد.
        </Alert>
      )}

      <Paper sx={{ p: 3, mb: 3 }}>
        <form onSubmit={submit}>
          <Stack spacing={2}>
            <TextField
              name="first_name"
              label="نام"
              defaultValue={profile?.first_name ?? ""}
              required
              fullWidth
            />
            <TextField
              name="last_name"
              label="نام خانوادگی"
              defaultValue={profile?.last_name ?? ""}
              required
              fullWidth
            />
            <TextField
              name="license_number"
              label="شماره پروانه پزشکی"
              defaultValue={profile?.license_number ?? ""}
              required
              fullWidth
            />
            <Box>
              <Button
                type="submit"
                variant="contained"
                disabled={save.isPending}
                startIcon={
                  save.isPending ? <CircularProgress size={18} color="inherit" /> : null
                }
              >
                {save.isPending ? "در حال ذخیره…" : "ذخیرهٔ تغییرات"}
              </Button>
            </Box>
          </Stack>
        </form>
      </Paper>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          وضعیت تأیید (فقط-خواندنی)
        </Typography>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 1 }}>
          <Chip
            label={verification.label}
            color={
              verification.severity === "success"
                ? "success"
                : verification.severity === "error"
                  ? "error"
                  : "warning"
            }
          />
          <Typography variant="body2" color="text.secondary">
            این وضعیت تنها توسط تیم تأیید پلتفرم تغییر می‌کند.
          </Typography>
        </Box>
        {profile?.verified_at && (
          <Typography variant="body2">
            زمان تأیید: {new Date(profile.verified_at).toLocaleString("fa-IR")}
          </Typography>
        )}
        {profile?.verified_note && (
          <Typography variant="body2">یادداشت بررسی: {profile.verified_note}</Typography>
        )}

        <Divider sx={{ my: 2 }} />
        <Typography variant="body2" color="text.secondary">
          تخصص: در قرارداد فعلی (OPS-013/OPS-080) فیلد تخصص ارائه نمی‌شود؛
          نمایش مقدار ساختگی مجاز نیست.
        </Typography>
      </Paper>
    </Box>
  );
}
