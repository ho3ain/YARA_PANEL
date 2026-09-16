import { useState } from "react";
import {
  TextField,
  Button,
  Box,
  Typography,
  CircularProgress
} from "@mui/material";

import { login } from "../../api/authApi";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function LoginForm() {

  const navigate = useNavigate();

  const { loginUser, loadUser } = useAuth();

  const [form, setForm] = useState({
    email: "",
    password: ""
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm({
      ...form,
      [name]: value
    });
  };

  const handleSubmit = async (e) => {

    e.preventDefault();

    setLoading(true);
    setErrors({});

    try {

      const res = await login(form);

      // ✅ ذخیره توکن‌ها در AuthContext
      loginUser(res.data);

      // ✅ دریافت اطلاعات کاربر
      await loadUser();

      // رفتن به فضای کاری خودِ کاربر. «/» همان HomeRedirect روتر است که با
      // defaultWorkspacePath(user.role) مقصد را انتخاب می‌کند؛ پیش از این اینجا
      // "/dashboard" سخت‌نویسی شده بود که یک alias قدیمی و ثابت به «/pharmacy»
      // است، در نتیجه admin/support/doctor بعد از ورود موفق روی صفحهٔ
      // «۴۰۳ دسترسی مجاز نیست» فرود می‌آمدند (فقط داروخانه‌دار درست می‌رسید).
      navigate("/");

    } catch (err) {

      const msg =
        err?.response?.data?.message ||
        "ایمیل یا رمز عبور نادرست است.";

      setErrors({ general: msg });

    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{
        width: 350,
        mx: "auto",
        mt: 8,
        display: "flex",
        flexDirection: "column",
        gap: 2,
        p: 3,
        boxShadow: 3,
        borderRadius: 3,
        bgcolor: "background.paper",
      }}
    >
      <Typography variant="h5" textAlign="center">
        ورود
      </Typography>

      <TextField
        name="email"
        label="ایمیل"
        value={form.email}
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
        error={Boolean(errors.general)}
      />

      {errors.general && (
        <Typography
          color="error"
          variant="caption"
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
          ? <CircularProgress size={22} color="inherit" />
          : "ورود"}
      </Button>
    </Box>
  );
}
