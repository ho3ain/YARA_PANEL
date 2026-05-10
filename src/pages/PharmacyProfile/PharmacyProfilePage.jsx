import { useEffect, useState } from "react";
import { Box, Paper, Typography } from "@mui/material";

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

export default function PharmacyProfilePage() {
  const [profile, setProfile] = useState({});
  const [pharmacy, setPharmacy] = useState(null);

  useEffect(() => {
    loadLocalData();
    loadApiData();
  }, []);

  const loadLocalData = () => {
    const saved = localStorage.getItem("pharmacy_profile");

    if (!saved) return;

    const data = JSON.parse(saved);

    setProfile({
      first_name: data.first_name || "",
      last_name: data.last_name || "",
      phone_number: data.phone_number || "",
      national_code: data.national_code || "",
    });

    setPharmacy({
      name: data.pharmacy_name || "",
      phone_number: data.pharmacy_phone || "",
      license_number: data.license_number || "",
      address: data.address || "",
      postal_code: data.postal_code || "",
    });
  };

  const loadApiData = async () => {
    try {
      const profileRes = await getPharmacistProfile();
      if (profileRes?.data) {
        setProfile(profileRes.data);
      }
    } catch (e) {}

    try {
      const pharmacyRes = await listPharmacies();
      if (pharmacyRes?.data?.length) {
        setPharmacy(pharmacyRes.data[0]);
      }
    } catch (e) {}
  };

  const updateLocalStorage = (updatedProfile, updatedPharmacy) => {
    const current = JSON.parse(localStorage.getItem("pharmacy_profile") || "{}");

    const merged = {
      ...current,
      ...updatedProfile,
      pharmacy_name: updatedPharmacy?.name ?? current.pharmacy_name,
      pharmacy_phone: updatedPharmacy?.phone_number ?? current.pharmacy_phone,
      license_number: updatedPharmacy?.license_number ?? current.license_number,
      address: updatedPharmacy?.address ?? current.address,
      postal_code: updatedPharmacy?.postal_code ?? current.postal_code,
    };

    localStorage.setItem("pharmacy_profile", JSON.stringify(merged));
  };

  const updateProfileField = async (field, value) => {
    const updated = { ...profile, [field]: value };
    setProfile(updated);

    updateLocalStorage(updated, pharmacy);

    try {
      await updatePharmacistProfile({ [field]: value });
    } catch (e) {}
  };

  const updatePharmacyField = async (field, value) => {
    let updatedPharmacy;

    if (!pharmacy) {
      updatedPharmacy = { [field]: value };
      setPharmacy(updatedPharmacy);

      updateLocalStorage(profile, updatedPharmacy);

      try {
        const res = await createPharmacy({ [field]: value });
        setPharmacy(res.data);
      } catch (e) {}

      return;
    }

    updatedPharmacy = {
      ...pharmacy,
      [field]: value,
    };

    setPharmacy(updatedPharmacy);

    updateLocalStorage(profile, updatedPharmacy);

    try {
      await updatePharmacy(pharmacy.id, { [field]: value });
    } catch (e) {}
  };

  return (
    <Box sx={{ maxWidth: 800, mx: "auto", mt: 4 }}>

      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6" gutterBottom>
          اطلاعات داروساز
        </Typography>

        <EditableField
          label="نام"
          value={profile.first_name}
          onSave={(v) => updateProfileField("first_name", v)}
        />

        <EditableField
          label="نام خانوادگی"
          value={profile.last_name}
          onSave={(v) => updateProfileField("last_name", v)}
        />

        <EditableField
          label="شماره تماس"
          value={profile.phone_number}
          onSave={(v) => updateProfileField("phone_number", v)}
        />

        <EditableField
          label="کد ملی"
          value={profile.national_code}
          onSave={(v) => updateProfileField("national_code", v)}
        />
      </Paper>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          اطلاعات داروخانه
        </Typography>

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
      </Paper>

    </Box>
  );
}
