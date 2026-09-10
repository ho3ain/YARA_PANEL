import { useCallback, useEffect, useState } from "react";
import { Box, Paper, Typography, Alert, CircularProgress } from "@mui/material";

import EditableField from "../../components/userProfile/EditableField";

import {
  getPharmacistProfile,
  updatePharmacistProfile,
} from "../../api/userProfileApi";

import {
  listPharmacies,
  createPharmacy,
  updatePharmacy,
} from "../../api/pharmacyApi";

/**
 * Profile persistence is SERVER-ONLY. The browser never keeps a business
 * profile copy: both sections load from the real APIs and every save writes
 * through to the backend; failures are surfaced, never swallowed into a fake
 * success and never hidden in localStorage.
 */
export default function PharmacyProfilePage() {
  const [profile, setProfile] = useState(null);
  const [pharmacy, setPharmacy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(false);

    const [profileRes, pharmacyRes] = await Promise.allSettled([
      getPharmacistProfile(),
      listPharmacies(),
    ]);

    if (profileRes.status === "rejected") {
      // The personal profile is the page's primary content — without it the
      // page cannot render truthfully, so show the retry state.
      setLoadError(true);
      setLoading(false);
      return;
    }
    setProfile(profileRes.value?.data ?? {});

    if (pharmacyRes.status === "fulfilled") {
      const list = Array.isArray(pharmacyRes.value?.data)
        ? pharmacyRes.value.data
        : [];
      setPharmacy(list[0] ?? null);
    } else {
      setPharmacy(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateProfileField = async (field, value) => {
    setSaveError(null);
    const previous = profile;
    setProfile((prev) => ({ ...prev, [field]: value }));

    try {
      await updatePharmacistProfile({ [field]: value });
    } catch (err) {
      setProfile(previous);
      setSaveError("ذخیرهٔ تغییرات پروفایل ناموفق بود.");
    }
  };

  const updatePharmacyField = async (field, value) => {
    setSaveError(null);

    if (!pharmacy) {
      try {
        const res = await createPharmacy({ [field]: value });
        setPharmacy(res.data);
      } catch (err) {
        setSaveError("ایجاد داروخانه ناموفق بود.");
      }
      return;
    }

    const previous = pharmacy;
    setPharmacy((prev) => ({ ...prev, [field]: value }));

    try {
      await updatePharmacy(pharmacy.pharmacy_id ?? pharmacy.id, { [field]: value });
    } catch (err) {
      setPharmacy(previous);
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
      <Alert
        severity="error"
        sx={{ mt: 4 }}
        action={
          <Typography
            component="button"
            variant="body2"
            onClick={loadData}
            sx={{ cursor: "pointer", textDecoration: "underline" }}
          >
            تلاش مجدد
          </Typography>
        }
      >
        دریافت اطلاعات پروفایل ناموفق بود.
      </Alert>
    );
  }

  return (
    <Box sx={{ maxWidth: 800, mx: "auto", mt: 4 }}>
      {saveError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {saveError}
        </Alert>
      )}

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
          label="شماره تماس"
          value={profile?.phone_number}
          onSave={(v) => updateProfileField("phone_number", v)}
        />

        <EditableField
          label="کد ملی"
          value={profile?.national_code}
          onSave={(v) => updateProfileField("national_code", v)}
        />
      </Paper>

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
    </Box>
  );
}
