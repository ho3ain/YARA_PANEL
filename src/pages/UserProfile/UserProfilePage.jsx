import { useState } from "react";
import {
  Alert,
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Stack,
  CircularProgress,
} from "@mui/material";
import { useNavigate } from "react-router-dom";

import { updatePharmacistProfile } from "../../api/userProfileApi";
import { createPharmacy, updatePharmacy, listPharmacies } from "../../api/pharmacyApi";

const EMPTY_FORM = {
  first_name: "",
  last_name: "",
  phone_number: "",
  national_code: "",
  pharmacy_name: "",
  pharmacy_phone: "",
  license_number: "",
  address: "",
  postal_code: "",
};

/**
 * The onboarding form persists through the REAL APIs only:
 * PATCH /pharmacist/profile/me for the personal section and the pharmacy
 * surface (POST /pharmacy or PATCH /pharmacy/{id}) for the organization
 * section. Nothing is written to localStorage — the browser is never the
 * source of truth for business data.
 */
export default function UserProfilePage() {
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (field) => (event) => {
    setForm({
      ...form,
      [field]: event.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      await updatePharmacistProfile({
        first_name: form.first_name || undefined,
        last_name: form.last_name || undefined,
        phone_number: form.phone_number || undefined,
        national_code: form.national_code || undefined,
      });

      const pharmacyPayload = {
        name: form.pharmacy_name || undefined,
        phone_number: form.pharmacy_phone || undefined,
        license_number: form.license_number || undefined,
        address: form.address || undefined,
        postal_code: form.postal_code || undefined,
      };

      const hasPharmacyData = Object.values(pharmacyPayload).some(Boolean);

      if (hasPharmacyData) {
        let existing = null;
        try {
          const list = await listPharmacies();
          existing = Array.isArray(list?.data) ? list.data[0] ?? null : null;
        } catch (err) {
          existing = null;
        }

        if (existing) {
          await updatePharmacy(
            existing.pharmacy_id ?? existing.id,
            pharmacyPayload,
          );
        } else {
          await createPharmacy(pharmacyPayload);
        }
      }

      navigate("/dashboard");
    } catch (err) {
      setError("ذخیرهٔ اطلاعات ناموفق بود؛ لطفاً دوباره تلاش کنید.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 700, mx: "auto", mt: 6 }}>
      <Paper sx={{ p: 4 }}>
        <Typography variant="h5" gutterBottom>
          تکمیل اطلاعات داروساز
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <form onSubmit={handleSubmit}>
          <Stack spacing={2}>
            <Typography variant="subtitle1">اطلاعات شخصی</Typography>

            <TextField
              label="نام"
              value={form.first_name}
              onChange={handleChange("first_name")}
              fullWidth
            />

            <TextField
              label="نام خانوادگی"
              value={form.last_name}
              onChange={handleChange("last_name")}
              fullWidth
            />

            <TextField
              label="شماره تماس"
              value={form.phone_number}
              onChange={handleChange("phone_number")}
              fullWidth
            />

            <TextField
              label="کد ملی"
              value={form.national_code}
              onChange={handleChange("national_code")}
              fullWidth
            />

            <Typography variant="subtitle1" sx={{ mt: 2 }}>
              اطلاعات داروخانه
            </Typography>

            <TextField
              label="نام داروخانه"
              value={form.pharmacy_name}
              onChange={handleChange("pharmacy_name")}
              fullWidth
            />

            <TextField
              label="تلفن داروخانه"
              value={form.pharmacy_phone}
              onChange={handleChange("pharmacy_phone")}
              fullWidth
            />

            <TextField
              label="شماره پروانه"
              value={form.license_number}
              onChange={handleChange("license_number")}
              fullWidth
            />

            <TextField
              label="آدرس"
              value={form.address}
              onChange={handleChange("address")}
              fullWidth
              multiline
              rows={2}
            />

            <TextField
              label="کد پستی"
              value={form.postal_code}
              onChange={handleChange("postal_code")}
              fullWidth
            />

            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={saving}
              startIcon={saving ? <CircularProgress size={18} color="inherit" /> : null}
              sx={{ mt: 2 }}
            >
              {saving ? "در حال ذخیره…" : "ذخیره اطلاعات"}
            </Button>
          </Stack>
        </form>
      </Paper>
    </Box>
  );
}
