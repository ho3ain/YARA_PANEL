import { useState } from "react";
import { Box, Paper, Typography, TextField, Button, Stack } from "@mui/material";
import { useNavigate } from "react-router-dom";

export default function UserProfilePage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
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

  const handleChange = (field) => (event) => {
    setForm({
      ...form,
      [field]: event.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    localStorage.setItem("pharmacy_profile", JSON.stringify(form));

    navigate("/dashboard");
  };

  return (
    <Box sx={{ maxWidth: 700, mx: "auto", mt: 6 }}>
      <Paper sx={{ p: 4 }}>
        <Typography variant="h5" gutterBottom>
          تکمیل اطلاعات داروساز
        </Typography>

        <form onSubmit={handleSubmit}>
          <Stack spacing={2}>

            <Typography variant="subtitle1">
              اطلاعات شخصی
            </Typography>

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
              sx={{ mt: 2 }}
            >
              ذخیره اطلاعات
            </Button>

          </Stack>
        </form>
      </Paper>
    </Box>
  );
}
