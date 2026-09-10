import { useState } from "react";
import { Box, Paper, Typography, Alert, CircularProgress } from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";

import EditableField from "../../components/userProfile/EditableField";

import { updatePharmacistProfile } from "../../api/userProfileApi";

import {
  createPharmacy,
  updatePharmacy,
} from "../../api/pharmacyApi";

import {
  usePharmacistProfile,
  useMyPharmacies,
  queryKeys,
} from "../../api/hooks";
import { useAuth } from "../../context/AuthContext";

/**
 * Profile persistence is SERVER-ONLY. The browser never keeps a business
 * profile copy: both sections load from the real APIs and every save writes
 * through to the backend; failures are surfaced, never swallowed into a fake
 * success and never hidden in localStorage.
 */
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
    refetch,
  } = usePharmacistProfile();
  const { data: pharmaciesData } = useMyPharmacies();

  const profile = profileData ?? {};
  const pharmacyList = Array.isArray(pharmaciesData) ? pharmaciesData : [];
  const pharmacy = pharmacyList[0] ?? null;
  const loading = profileLoading;
  const loadError = profileError;

  const updateProfileField = async (field, value) => {
    setSaveError(null);
    const previous = profileData;
    queryClient.setQueryData(queryKeys.pharmacistProfile(user?.user_id ?? "anonymous"), {
      ...profile,
      [field]: value,
    });

    try {
      await updatePharmacistProfile({ [field]: value });
      queryClient.invalidateQueries({
        queryKey: queryKeys.pharmacistProfile(user?.user_id ?? "anonymous"),
      });
    } catch (err) {
      queryClient.setQueryData(
        queryKeys.pharmacistProfile(user?.user_id ?? "anonymous"),
        previous,
      );
      setSaveError("ذخیرهٔ تغییرات پروفایل ناموفق بود.");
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
