import { useState } from "react";
import { Box, Button, Paper } from "@mui/material";

import PharmacistInfoStep from "./PharmacistInfoStep";
import PharmacyInfoStep from "./PharmacyInfoStep";

export default function UserProfileWizard() {
  const [step, setStep] = useState(1);

  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    phone_number: "",
    national_code: "",

    pharmacy_name: "",
    pharmacy_phone: "",
    license_number: "",
    address: "",
    postal_code: "",
  });

  const updateField = (field, value) => {
    setFormData({
      ...formData,
      [field]: value,
    });
  };

  const handleFinish = () => {
    localStorage.setItem(
      "pharmacy_profile",
      JSON.stringify(formData)
    );

    window.location.href = "/dashboard";
  };

  return (
    <Box sx={{ maxWidth: 700, mx: "auto", mt: 5 }}>
      <Paper sx={{ p: 4 }}>

        {step === 1 && (
          <PharmacistInfoStep
            data={formData}
            updateField={updateField}
          />
        )}

        {step === 2 && (
          <PharmacyInfoStep
            data={formData}
            updateField={updateField}
          />
        )}

        <Box sx={{ mt: 3, display: "flex", gap: 2 }}>

          {step > 1 && (
            <Button
              variant="outlined"
              onClick={() => setStep(step - 1)}
            >
              قبلی
            </Button>
          )}

          {step < 2 ? (
            <Button
              variant="contained"
              onClick={() => setStep(step + 1)}
            >
              بعدی
            </Button>
          ) : (
            <Button
              variant="contained"
              onClick={handleFinish}
            >
              ثبت اطلاعات
            </Button>
          )}

        </Box>

      </Paper>
    </Box>
  );
}
