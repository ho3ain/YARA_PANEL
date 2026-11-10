import ProfessionalPublicEditor from "../../components/professionals/ProfessionalPublicEditor";

import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";

import EditableField from "../../components/userProfile/EditableField";
import { updatePharmacistProfile } from "../../api/userProfileApi";
import { usePharmacistProfile, queryKeys } from "../../api/hooks";
import { useAuth } from "../../context/AuthContext";
import { describeProfileSaveError } from "../../utils/staffProfileErrors";

/**
 * PHR Phase-3 — «پروفایل کاربر» (current user ONLY).
 *
 * Identity is server-derived: everything loads from GET /pharmacist/profile/me
 * (the backend resolves it from the token's user) and saves go through
 * PATCH /pharmacist/profile/me. No user id is ever taken from the client.
 *
 * Field truthfulness (PHR-014 step 3 + §43-52):
 *  - نام / نام خانوادگی: REAL columns (user_profiles.pharmacists) — editable.
 *  - ایمیل / شماره تماس: the actor's OWN contact identity, projected
 *    read-only by the backend. Phone is the LOGIN identity (unique, OTP-capable)
 *    and has NO update endpoint — rendering an editable phone input would be
 *    a fake capability, so it is read-only with an honest note.
 *  - کد ملی: NOT_AVAILABLE — no national-id column exists anywhere in the
 *    data model. No dead input is rendered (never invented).
 *  - Historical note (superseded): avatar upload is now in ProfessionalPublicEditor.
 *    Previously there was no media/upload infrastructure
 *    (no upload endpoint, no storage); profile_picture_url is a bare URL
 *    column with nothing serving files, and a URL text box would be a fake
 *    avatar pipeline.
 *  - تغییر رمز عبور: NOT_AVAILABLE — no self-service password-change
 *    endpoint exists (only an admin-initiated reset in the admin module,
 *    which is out of this page's scope). No fake form is rendered.
 *
 * The old page was an onboarding form that submitted phone_number /
 * national_code / postal_code — fields the backend DTOs do not have; the
 * global ValidationPipe (whitelist) silently STRIPPED them, producing fake
 * saves. Those dead affordances are gone. Pharmacy creation moved to the
 * pharmacy-profile page, scoped by GET /pharmacy/me (never list row #1).
 */

function CreateProfileForm({ onCreated, onError }) {
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    license_number: "",
  });
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const payload = {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
      };
      if (form.license_number.trim()) {
        payload.license_number = form.license_number.trim();
      }
      await updatePharmacistProfile(payload);
      await onCreated();
    } catch (err) {
      onError(describeProfileSaveError(err, "profile").message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Paper sx={{ p: 3, mb: 4 }}>
      <Typography variant="h6" gutterBottom>
        ساخت پروفایل داروساز
      </Typography>
      <Alert severity="info" sx={{ mb: 2 }}>
        پروفایل شما هنوز ساخته نشده است. نام و شمارهٔ پروانهٔ داروسازی را وارد و
        ذخیره کنید؛ سپس بخش پروفایل عمومی در دسترس خواهد بود.
      </Alert>
      <form onSubmit={submit}>
        <Stack spacing={2}>
          <TextField
            label="نام"
            required
            value={form.first_name}
            disabled={saving}
            onChange={(e) => setForm({ ...form, first_name: e.target.value })}
          />
          <TextField
            label="نام خانوادگی"
            required
            value={form.last_name}
            disabled={saving}
            onChange={(e) => setForm({ ...form, last_name: e.target.value })}
          />
          <TextField
            label="شماره پروانه داروساز"
            required
            value={form.license_number}
            disabled={saving}
            onChange={(e) =>
              setForm({ ...form, license_number: e.target.value })
            }
            helperText="الزامی و یکتا است؛ تأیید حرفه‌ای جداگانه توسط یارا انجام می‌شود."
          />
          <Button
            type="submit"
            variant="contained"
            disabled={
              saving ||
              !form.first_name.trim() ||
              !form.last_name.trim() ||
              !form.license_number.trim()
            }
          >
            {saving ? "در حال ذخیره…" : "ذخیره و ساخت پروفایل"}
          </Button>
        </Stack>
      </form>
    </Paper>
  );
}

export default function UserProfilePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [saveError, setSaveError] = useState(null);
  const [notice, setNotice] = useState(null);

  const {
    data: profile,
    isPending,
    isError,
    error: errorObject,
    refetch,
  } = usePharmacistProfile();

  const profileMissing = isError && errorObject?.status === 404;
  const loadError = isError && !profileMissing;

  const invalidateProfile = () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: queryKeys.pharmacistProfile(user?.user_id),
      }),
      queryClient.invalidateQueries({
        queryKey: ["public-professional", "me", user?.user_id],
      }),
    ]);

  const saveField = async (field, value) => {
    setSaveError(null);
    try {
      await updatePharmacistProfile({ [field]: value });
      await invalidateProfile();
      setNotice("پروفایل شما ذخیره شد.");
    } catch (err) {
      setSaveError(describeProfileSaveError(err, "profile").message);
      throw err; // keep the field open — a failed save is never a success
    }
  };

  if (isPending) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
        <CircularProgress aria-label="در حال دریافت پروفایل" />
      </Box>
    );
  }

  if (loadError) {
    return (
      <Box sx={{ maxWidth: 700, mx: "auto", mt: 6 }}>
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => refetch()}>
              تلاش مجدد
            </Button>
          }
        >
          دریافت اطلاعات پروفایل ناموفق بود.
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 700, mx: "auto", mt: 6 }}>
      {saveError && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          onClose={() => setSaveError(null)}
        >
          {saveError}
        </Alert>
      )}
      {notice && (
        <Alert
          severity="success"
          sx={{ mb: 2 }}
          onClose={() => setNotice(null)}
        >
          {notice}
        </Alert>
      )}

      {profileMissing ? (
        <CreateProfileForm
          onCreated={invalidateProfile}
          onError={setSaveError}
        />
      ) : (
        <Paper sx={{ p: 3, mb: 4 }}>
          <Typography variant="h6" gutterBottom>
            اطلاعات شخصی
          </Typography>

          <EditableField
            label="نام"
            value={profile?.first_name}
            onSave={(v) => saveField("first_name", v)}
          />
          <EditableField
            label="نام خانوادگی"
            value={profile?.last_name}
            onSave={(v) => saveField("last_name", v)}
          />

          <Typography variant="subtitle2" sx={{ mt: 3 }} gutterBottom>
            اطلاعات تماس (فقط خواندنی)
          </Typography>
          <EditableField label="ایمیل" value={profile?.email} readOnly />
          <EditableField
            label="شماره تماس"
            value={profile?.phone_number}
            readOnly
            readOnlyNote="(تغییر شماره تماس در حال حاضر پشتیبانی نمی‌شود)"
          />
        </Paper>
      )}

      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6" gutterBottom>
          قابلیت‌های در دسترس نبودن
        </Typography>
        <Typography variant="body2" color="text.secondary">
          این موارد در backend فعلی وجود ندارند و به‌جای ورودی ساختگی، صادقانه
          اعلام می‌شوند:
        </Typography>
        <ul style={{ marginTop: 8 }}>
          <li>
            <Typography variant="body2">
              کد ملی — فیلدی برای آن در مدل داده وجود ندارد.
            </Typography>
          </li>
          <li>
            <Typography variant="body2">
              تغییر رمز عبور — endpoint خودسرویس تغییر رمز وجود ندارد (بازنشانی
              رمز فقط از مسیر مدیر کاربران ممکن است).
            </Typography>
          </li>
        </ul>
      </Paper>

      {!profileMissing && (
        <Alert severity="info">
          تغییر نام یا شمارهٔ پروانه نیازمند بررسی مجدد هویت است و نمایش عمومی
          را تا تأیید متوقف می‌کند.
        </Alert>
      )}
      {!profileMissing && <ProfessionalPublicEditor />}

      <Button
        variant="outlined"
        onClick={() => navigate("/pharmacy/pharmacy-profile")}
      >
        رفتن به پروفایل داروخانه
      </Button>
    </Box>
  );
}
