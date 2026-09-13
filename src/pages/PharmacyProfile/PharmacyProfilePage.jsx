import { useState } from "react";
import {
  Box,
  Paper,
  Typography,
  Alert,
  Button,
  CircularProgress,
  Divider,
  Stack,
  TextField,
} from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";

import EditableField from "../../components/userProfile/EditableField";

import { updatePharmacistProfile } from "../../api/userProfileApi";
import { createPharmacy, updatePharmacy } from "../../api/pharmacyApi";

import {
  usePharmacistProfile,
  useMyPharmacies,
  usePharmacyBranches,
  queryKeys,
} from "../../api/hooks";
import { useAuth } from "../../context/AuthContext";

/**
 * Profile persistence is SERVER-ONLY. The browser never keeps a business
 * profile copy: both sections load from the real APIs and every save writes
 * through to the backend; failures are surfaced, never swallowed into a fake
 * success and never hidden in localStorage.
 *
 * OPS-072:
 *   - «شماره پروانه داروساز» lives in the pharmacist section and persists
 *     through PATCH /pharmacist/profile/me — the CANONICAL license_number
 *     path. Registration does NOT collect the license any more (that value
 *     used to be silently discarded); the FIRST save here creates the profile
 *     row together with the license (create-if-absent, documented in the
 *     OpenAPI).
 *   - A 404 from GET (freshly registered pharmacist, no profile yet) renders
 *     an explicit FIRST-SAVE form instead of a dead error: identity names are
 *     required by the backend (NOT NULL), the license is optional.
 *   - The pharmacist section no longer shows شماره تماس / کد ملی: those
 *     fields have NO column in user_profiles.pharmacists and were silently
 *     stripped server-side — dead affordances. The pharmacy's own phone stays
 *     in the pharmacy section (a real column).
 *   - «شعب داروخانه» lists the REAL GET /pharmacy/branch/by-pharmacy/{id}
 *     rows. Branch creation is owner-only on the backend and deliberately has
 *     no fake UI here.
 */

function BranchesSection({ pharmacyId }) {
  const { data: branches, isPending, isError } = usePharmacyBranches(pharmacyId);

  return (
    <Paper sx={{ p: 3, mb: 4 }}>
      <Typography variant="h6" gutterBottom>
        شعب داروخانه
      </Typography>
      {isPending && <CircularProgress size={22} aria-label="در حال دریافت شعب" />}
      {isError && (
        <Alert severity="warning" sx={{ mt: 1 }}>
          دریافت فهرست شعب ناموفق بود.
        </Alert>
      )}
      {!isPending && !isError && (branches ?? []).length === 0 && (
        <Typography variant="body2" color="text.secondary">
          شعبه‌ای برای این داروخانه ثبت نشده است.
        </Typography>
      )}
      {!isPending &&
        !isError &&
        (branches ?? []).map((b) => (
          <Box key={b.branch_id ?? b.id} sx={{ mb: 1 }}>
            <Typography variant="body2" fontWeight={600}>
              {b.branch_name ?? "—"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {[b.address, b.phone_number].filter(Boolean).join(" — ") || "بدون جزئیات"}
            </Typography>
          </Box>
        ))}
    </Paper>
  );
}

/** First save = profile creation (create-if-absent on the backend). */
function CreateProfileForm({ onCreated, onError }) {
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    license_number: "",
  });
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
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
      onError(
        err?.code === "CONFLICT" || err?.status === 409
          ? "این شماره پروانه قبلاً ثبت شده است."
          : "ساخت پروفایل ناموفق بود؛ لطفاً دوباره تلاش کنید.",
      );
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
        پروفایل شما هنوز ساخته نشده است. با اولین ذخیره، پروفایل — و در صورت
        ورود، شماره پروانهٔ داروسازی — به‌صورت رسمی ثبت می‌شود.
      </Alert>
      <form onSubmit={submit}>
        <Stack spacing={2}>
          <TextField
            label="نام"
            required
            value={form.first_name}
            onChange={(e) => setForm({ ...form, first_name: e.target.value })}
          />
          <TextField
            label="نام خانوادگی"
            required
            value={form.last_name}
            onChange={(e) => setForm({ ...form, last_name: e.target.value })}
          />
          <TextField
            label="شماره پروانه داروساز"
            value={form.license_number}
            onChange={(e) => setForm({ ...form, license_number: e.target.value })}
            helperText="یکتا است؛ در صورت تکراری‌بودن، خطای صریح نمایش داده می‌شود."
          />
          <Button
            type="submit"
            variant="contained"
            disabled={saving || !form.first_name.trim() || !form.last_name.trim()}
          >
            {saving ? "در حال ذخیره…" : "ذخیره و ساخت پروفایل"}
          </Button>
        </Stack>
      </form>
    </Paper>
  );
}

export default function PharmacyProfilePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [saveError, setSaveError] = useState(null);

  // Load path via OPS-024 React Query — same honest semantics as before:
  // the personal profile is primary (error ⇒ retry state); the org list is
  // secondary (error ⇒ shown as "no pharmacy yet").
  const {
    data: profileData,
    isPending: profileLoading,
    isError: profileError,
    error: profileErrorObject,
    refetch,
  } = usePharmacistProfile();
  const { data: pharmaciesData } = useMyPharmacies();

  const profile = profileData ?? {};
  const pharmacyList = Array.isArray(pharmaciesData) ? pharmaciesData : [];
  const pharmacy = pharmacyList[0] ?? null;
  const loading = profileLoading;
  // A 404 is NOT a failure: it is the documented "profile not created yet"
  // state → first-save form. Everything else keeps the retry alert.
  const profileMissing = profileError && profileErrorObject?.status === 404;
  const loadError = profileError && !profileMissing;

  const invalidateProfile = async () => {
    await queryClient.invalidateQueries({
      queryKey: queryKeys.pharmacistProfile(user?.user_id ?? "anonymous"),
    });
  };

  const updateProfileField = async (field, value) => {
    setSaveError(null);
    const previous = profileData;
    queryClient.setQueryData(queryKeys.pharmacistProfile(user?.user_id ?? "anonymous"), {
      ...profile,
      [field]: value,
    });

    try {
      await updatePharmacistProfile({ [field]: value });
      await invalidateProfile();
    } catch (err) {
      queryClient.setQueryData(
        queryKeys.pharmacistProfile(user?.user_id ?? "anonymous"),
        previous,
      );
      if (err?.status === 409 || err?.code === "CONFLICT") {
        setSaveError("این شماره پروانه قبلاً ثبت شده است.");
      } else {
        setSaveError("ذخیرهٔ تغییرات پروفایل ناموفق بود.");
      }
    }
  };

  const updatePharmacyField = async (field, value) => {
    setSaveError(null);

    if (!pharmacy) {
      try {
        await createPharmacy({ [field]: value });
        queryClient.invalidateQueries({ queryKey: ["pharmacy", "orgs"] });
      } catch (err) {
        setSaveError("ایجاد داروخانه ناموفق بود.");
      }
      return;
    }

    try {
      await updatePharmacy(pharmacy.pharmacy_id ?? pharmacy.id, { [field]: value });
      queryClient.invalidateQueries({ queryKey: ["pharmacy", "orgs"] });
    } catch (err) {
      setSaveError("ذخیرهٔ اطلاعات داروخانه ناموفق بود.");
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (loadError) {
    return (
      <Box sx={{ maxWidth: 800, mx: "auto", mt: 4 }}>
        <Alert
          severity="error"
          sx={{ mt: 4 }}
          action={
            <Typography
              component="button"
              variant="body2"
              onClick={() => refetch()}
              sx={{ cursor: "pointer", textDecoration: "underline" }}
            >
              تلاش مجدد
            </Typography>
          }
        >
          دریافت اطلاعات پروفایل ناموفق بود.
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 800, mx: "auto", mt: 4 }}>
      {saveError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {saveError}
        </Alert>
      )}

      {profileMissing ? (
        <CreateProfileForm onCreated={invalidateProfile} onError={setSaveError} />
      ) : (
        <Paper sx={{ p: 3, mb: 4 }}>
          <Typography variant="h6" gutterBottom>
            اطلاعات داروساز
          </Typography>

          <EditableField
            label="نام"
            value={profile?.first_name}
            onSave={(v) => updateProfileField("first_name", v)}
          />

          <EditableField
            label="نام خانوادگی"
            value={profile?.last_name}
            onSave={(v) => updateProfileField("last_name", v)}
          />

          <EditableField
            label="شماره پروانه داروساز"
            value={profile?.license_number}
            onSave={(v) => updateProfileField("license_number", v)}
          />
        </Paper>
      )}

      <BranchesSection pharmacyId={pharmacy?.pharmacy_id ?? pharmacy?.id} />

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          اطلاعات داروخانه
        </Typography>

        {pharmacy ? (
          <>
            <EditableField
              label="نام داروخانه"
              value={pharmacy?.name}
              onSave={(v) => updatePharmacyField("name", v)}
            />

            <EditableField
              label="تلفن داروخانه"
              value={pharmacy?.phone_number}
              onSave={(v) => updatePharmacyField("phone_number", v)}
            />

            <EditableField
              label="شماره پروانه"
              value={pharmacy?.license_number}
              onSave={(v) => updatePharmacyField("license_number", v)}
            />

            <EditableField
              label="آدرس"
              value={pharmacy?.address}
              onSave={(v) => updatePharmacyField("address", v)}
            />

            <EditableField
              label="کد پستی"
              value={pharmacy?.postal_code}
              onSave={(v) => updatePharmacyField("postal_code", v)}
            />
          </>
        ) : (
          <Alert severity="info">
            هنوز داروخانه‌ای به حساب شما متصل نشده است؛ پس از اتصال سازمانی،
            اطلاعات داروخانه از همین صفحه قابل ویرایش خواهد بود.
          </Alert>
        )}
      </Paper>
      <Divider sx={{ mt: 3 }} />
      <Typography variant="caption" color="text.secondary">
        ذخیرهٔ هر بخش مستقیماً روی سرویس پشتیبان نوشته می‌شود؛ هیچ داده‌ای
        محلی نگهداری نمی‌شود.
      </Typography>
    </Box>
  );
}
