import { useState } from "react";
import {
  TextField,
  Button,
  Box,
  Typography,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";

import { useNavigate } from "react-router-dom";

import { registerPharmacist, login } from "../../api/authApi";
import { validatePassword } from "../../utils/passwordStrength";
import { useAuth } from "../../context/AuthContext";

export default function RegisterForm() {

  const navigate = useNavigate();

  const { loginUser, loadUser } = useAuth();

  // OPS-072: NO license_number here — POST /auth/register/pharmacist accepts
  // ONLY {email, phone_number, password}; collecting the license at
  // registration silently discarded it. The canonical persistence path is
  // PATCH /pharmacist/profile/me (first save on the pharmacy profile page
  // creates the profile row WITH the license).
  const [form, setForm] = useState({
    email: "",
    phone_number: "",
    password: "",
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const [successOpen, setSuccessOpen] = useState(false);

  const handleChange = (e) => {

    const { name, value } = e.target;

    setForm({
      ...form,
      [name]: value,
    });

    if (name === "password") {

      const result = validatePassword(value);

      setErrors((prev) => ({
        ...prev,
        password:
          result.strength === "Weak"
            ? "رمز عبور بیش از حد ضعیف است."
            : "",
      }));
    }
  };

  const handleSubmit = async (e) => {

    e.preventDefault();

    setLoading(true);
    setErrors({});

    try {

      // ✅ Register
      await registerPharmacist(form);

      // ✅ Auto Login
      const loginRes = await login({
        email: form.email,
        password: form.password,
      });

      // ✅ ذخیره توکن
      loginUser(loginRes.data);

      // ✅ load user
      await loadUser();

      // ✅ popup
      setSuccessOpen(true);

    } catch (err) {

      const msg =
        err?.response?.data?.message ||
        "ثبت‌نام ناموفق بود.";

      setErrors({ general: msg });

    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {

    setSuccessOpen(false);

    navigate("/user-profile");
  };

  return (
    <>
      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{
          width: "100%",
          maxWidth: 380,
          mx: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 2,
        }}
      >

        <TextField
          name="email"
          label="ایمیل"
          value={form.email}
          onChange={handleChange}
          required
          fullWidth
        />

        <TextField
          name="phone_number"
          label="شمارهٔ موبایل"
          value={form.phone_number}
          onChange={handleChange}
          required
          fullWidth
        />

        <TextField
          name="password"
          label="رمز عبور"
          type="password"
          value={form.password}
          onChange={handleChange}
          required
          fullWidth
          error={Boolean(errors.password)}
          helperText={errors.password}
        />

        {errors.general && (
          <Typography
            color="error"
            variant="body2"
            textAlign="center"
          >
            {errors.general}
          </Typography>
        )}

        <Button
          type="submit"
          variant="contained"
          disabled={loading}
        >
          {loading
            ? <CircularProgress size={24} color="inherit" />
            : "ساخت حساب کاربری"}
        </Button>

      </Box>

      <Dialog open={successOpen} onClose={handleContinue}>

        <DialogTitle>
          ثبت‌نام با موفقیت انجام شد
        </DialogTitle>

        <DialogContent>
          <Typography>
            حساب داروخانه‌دار شما ساخته شد. برای تکمیل اطلاعات و ثبت شمارهٔ پروانه به پروفایل داروخانه بروید.
          </Typography>
        </DialogContent>

        <DialogActions>
          <Button
            onClick={handleContinue}
            variant="contained"
          >
            ادامه و تکمیل پروفایل
          </Button>
        </DialogActions>

      </Dialog>
    </>
  );
}
