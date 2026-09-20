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
import { createPharmacy, updatePharmacy, createBranch } from "../../api/pharmacyApi";

import {
  usePharmacistProfile,
  useMyPharmacy,
  usePharmacyBranches,
  queryKeys,
} from "../../api/hooks";
import { useAuth } from "../../context/AuthContext";
import { describeProfileSaveError, PROFILE_MESSAGES } from "../../utils/staffProfileErrors";

/**
 * PHR Phase-3 — «پروفایل داروخانه».
 *
 * Profile persistence is SERVER-ONLY and the pharmacy scope is SERVER-DERIVED:
 * the current pharmacy comes from GET /pharmacy/me (membership/ownership
 * resolved on the backend). The previous implementation read row #1 of the
 * OPEN search list GET /pharmacy — a global list whose first row could be
 * ANOTHER organization's pharmacy; that mis-scoped read is gone.
 *
 * Field truthfulness (PHR-014):
 *  - نام داروخانه / شماره پروانه / تلفن / آدرس / ایمیل / موقعیت (latitude و
 *    longitude): REAL columns of pharmacy.pharmacies, persisted through
 *    PATCH /pharmacy/{id} (owner-only on the backend — PHA-003; a 403 is
 *    surfaced honestly).
 *  - کد پستی: NOT_AVAILABLE — the pharmacies table has no postal_code column
 *    and the update DTO has no such field. No dead input is rendered and no
 *    ignored data is ever submitted.
 *  - شعب: the REAL branch surface — GET /pharmacy/branch/by-pharmacy/{id}
 *    for the list and POST /pharmacy/branch for creation (owner-only on the
 *    backend; enforced there, surfaced honestly here). Branch update/delete
 *    endpoints do not exist → no fake affordances.
 *  - شماره پروانه یکتا است: duplicate → 409 → «این شماره پروانه قبلاً ثبت
 *    شده است.» — enforced by the DB UNIQUE constraint (race-safe); the
 *    message never reveals which pharmacy owns the license. Re-saving the
 *    SAME license is not a conflict.
 */

function BranchesSection({ pharmacyId, onNotice, onError }) {
  const queryClient = useQueryClient();
  const userId = useAuth().user?.user_id ?? "anonymous";
  const { data: branches, isPending, isError, refetch } = usePharmacyBranches(pharmacyId);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ branch_name: "", address: "", phone_number: "" });
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await createBranch({
        pharmacy_id: pharmacyId,
        branch_name: form.branch_name.trim(),
        ...(form.address.trim() ? { address: form.address.trim() } : {}),
        ...(form.phone_number.trim() ? { phone_number: form.phone_number.trim() } : {}),
      });
      setCreating(false);
      setForm({ branch_name: "", address: "", phone_number: "" });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.pharmacyBranches(userId, pharmacyId ?? "none"),
      });
      onNotice("شعبه ثبت شد.");
    } catch (err) {
      onError(describeProfileSaveError(err, "branch").message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Paper sx={{ p: 3, mb: 4 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Typography variant="h6" gutterBottom>
          شعب داروخانه
        </Typography>
        {pharmacyId && !creating && (
          <Button size="small" onClick={() => { setCreating(true); refetch(); }}>
            ثبت شعبه
          </Button>
        )}
      </Stack>
      {isPending && <CircularProgress size={22} aria-label="در حال دریافت شعب" />}
      {isError && (
        <Alert
          severity="warning"
          sx={{ mt: 1 }}
          action={<Button color="inherit" size="small" onClick={() => refetch()}>تلاش مجدد</Button>}
        >
          دریافت فهرست شعب ناموفق بود.
        </Alert>
      )}
      {!isPending && !isError && (branches ?? []).length === 0 && !creating && (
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

      {creating && (
        <form onSubmit={submit} style={{ marginTop: 12 }}>
          <Stack spacing={2}>
            <TextField
              label="نام شعبه"
              required
              value={form.branch_name}
              disabled={saving}
              onChange={(e) => setForm({ ...form, branch_name: e.target.value })}
            />
            <TextField
              label="آدرس شعبه"
              value={form.address}
              disabled={saving}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
            <TextField
              label="تلفن شعبه"
              value={form.phone_number}
              disabled={saving}
              dir="ltr"
              onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
            />
            <Box>
              <Button
                type="submit"
                variant="contained"
                size="small"
                disabled={saving || !form.branch_name.trim()}
              >
                {saving ? "در حال ذخیره…" : "ذخیره شعبه"}
              </Button>
              <Button
                size="small"
                sx={{ ml: 1 }}
                disabled={saving}
                onClick={() => setCreating(false)}
              >
                انصراف
              </Button>
            </Box>
          </Stack>
        </form>
      )}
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
        پروفایل شما هنوز ساخته نشده است. با اولین ذخیره، پروفایل — و در صورت
        ورود، شماره پروانهٔ داروسازی — به‌صورت رسمی ثبت می‌شود.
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
            value={form.license_number}
            disabled={saving}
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

/** Real pharmacy creation (POST /pharmacy — name + license are REQUIRED). */
function CreatePharmacyForm({ onCreated, onError }) {
  const [form, setForm] = useState({
    name: "",
    license_number: "",
    phone_number: "",
    address: "",
  });
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await createPharmacy({
        name: form.name.trim(),
        license_number: form.license_number.trim(),
        ...(form.phone_number.trim() ? { phone_number: form.phone_number.trim() } : {}),
        ...(form.address.trim() ? { address: form.address.trim() } : {}),
      });
      await onCreated();
    } catch (err) {
      onError(describeProfileSaveError(err, "create-pharmacy").message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Paper sx={{ p: 3, mb: 4 }}>
      <Typography variant="h6" gutterBottom>
        ثبت داروخانه
      </Typography>
      <Alert severity="info" sx={{ mb: 2 }}>
        هنوز داروخانه‌ای به حساب شما متصل نیست. نام داروخانه و شماره پروانه
        الزامی است؛ شماره پروانه یکتا است.
      </Alert>
      <form onSubmit={submit}>
        <Stack spacing={2}>
          <TextField
            label="نام داروخانه"
            required
            value={form.name}
            disabled={saving}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <TextField
            label="شماره پروانه"
            required
            value={form.license_number}
            disabled={saving}
            onChange={(e) => setForm({ ...form, license_number: e.target.value })}
            helperText="یکتا است؛ در صورت تکراری‌بودن، خطای صریح نمایش داده می‌شود."
          />
          <TextField
            label="تلفن داروخانه"
            value={form.phone_number}
            disabled={saving}
            dir="ltr"
            onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
          />
          <TextField
            label="آدرس"
            value={form.address}
            disabled={saving}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
          <Button
            type="submit"
            variant="contained"
            disabled={saving || !form.name.trim() || !form.license_number.trim()}
          >
            {saving ? "در حال ذخیره…" : "ثبت داروخانه"}
          </Button>
        </Stack>
      </form>
    </Paper>
  );
}

/** Client mirror of the backend DTO bounds — invalid input never fires a request. */
function parseCoordinate(raw, min, max) {
  const trimmed = String(raw).trim();
  if (trimmed === "") return { ok: true, value: undefined };
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < min || num > max) return { ok: false };
  return { ok: true, value: num };
}

export default function PharmacyProfilePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [saveError, setSaveError] = useState(null);
  const [notice, setNotice] = useState(null);

  // Load path via OPS-024 React Query — honest semantics:
  // the personal profile is primary (error ⇒ retry state); the current
  // pharmacy is SERVER-DERIVED via GET /pharmacy/me (404 ⇒ null ⇒ the real
  // creation form; other errors ⇒ retry alert).
  const {
    data: profileData,
    isPending: profileLoading,
    isError: profileError,
    error: profileErrorObject,
    refetch,
  } = usePharmacistProfile();
  const {
    data: pharmacy,
    isPending: pharmacyLoading,
    isError: pharmacyError,
    refetch: refetchPharmacy,
  } = useMyPharmacy();

  const profile = profileData ?? {};
  const loading = profileLoading || pharmacyLoading;
  // A 404 is NOT a failure: it is the documented "profile not created yet"
  // state → first-save form. Everything else keeps the retry alert.
  const profileMissing = profileError && profileErrorObject?.status === 404;
  const loadError = (profileError && !profileMissing) || pharmacyError;

  const invalidateProfile = async () => {
    await queryClient.invalidateQueries({
      queryKey: queryKeys.pharmacistProfile(user?.user_id ?? "anonymous"),
    });
  };

  const invalidateMyPharmacy = async () => {
    await queryClient.invalidateQueries({
      queryKey: queryKeys.myPharmacy(user?.user_id ?? "anonymous"),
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
      setNotice("پروفایل شما ذخیره شد.");
    } catch (err) {
      queryClient.setQueryData(
        queryKeys.pharmacistProfile(user?.user_id ?? "anonymous"),
        previous,
      );
      setSaveError(describeProfileSaveError(err, "profile").message);
      throw err; // keep the EditableField open — a failed save is never a success
    }
  };

  const updatePharmacyField = async (field, rawValue) => {
    setSaveError(null);

    let value = rawValue;
    if (field === "latitude" || field === "longitude") {
      const parsed = parseCoordinate(rawValue, field === "latitude" ? -90 : -180, field === "latitude" ? 90 : 180);
      if (!parsed.ok) {
        setSaveError(PROFILE_MESSAGES.invalidValues);
        throw new Error("invalid coordinate");
      }
      value = parsed.value;
    }

    try {
      await updatePharmacy(pharmacy.pharmacy_id, { [field]: value });
      await invalidateMyPharmacy();
      setNotice("پروفایل داروخانه ذخیره شد.");
    } catch (err) {
      setSaveError(describeProfileSaveError(err, "pharmacy").message);
      throw err; // keep the field open on failure
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
        <CircularProgress aria-label="در حال دریافت پروفایل" />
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
              onClick={() => {
                refetch();
                refetchPharmacy();
              }}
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
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setSaveError(null)}>
          {saveError}
        </Alert>
      )}
      {notice && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setNotice(null)}>
          {notice}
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

      {!profileMissing && pharmacy && (
        <BranchesSection
          pharmacyId={pharmacy.pharmacy_id}
          onNotice={setNotice}
          onError={setSaveError}
        />
      )}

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
              label="شماره پروانه"
              value={pharmacy?.license_number}
              onSave={(v) => updatePharmacyField("license_number", v)}
            />

            <EditableField
              label="تلفن داروخانه"
              value={pharmacy?.phone_number}
              onSave={(v) => updatePharmacyField("phone_number", v)}
            />

            <EditableField
              label="ایمیل داروخانه"
              value={pharmacy?.email}
              onSave={(v) => updatePharmacyField("email", v)}
            />

            <EditableField
              label="آدرس"
              value={pharmacy?.address}
              onSave={(v) => updatePharmacyField("address", v)}
            />

            <EditableField
              label="عرض جغرافیایی"
              type="number"
              value={pharmacy?.latitude}
              helperText="بین ۹۰- و ۹۰"
              onSave={(v) => updatePharmacyField("latitude", v)}
            />

            <EditableField
              label="طول جغرافیایی"
              type="number"
              value={pharmacy?.longitude}
              helperText="بین ۱۸۰- و ۱۸۰"
              onSave={(v) => updatePharmacyField("longitude", v)}
            />

            <Typography variant="caption" color="text.secondary" sx={{ mt: 1 }}>
              کد پستی و رسانه (عکس/لوگو) برای داروخانه در backend فعلی وجود
              ندارد؛ به همین دلیل ورودی ساختگی برای آن‌ها نمایش داده نمی‌شود.
            </Typography>
          </>
        ) : (
          <CreatePharmacyForm
            onCreated={async () => {
              await invalidateMyPharmacy();
              setNotice("داروخانه ثبت شد.");
            }}
            onError={setSaveError}
          />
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
