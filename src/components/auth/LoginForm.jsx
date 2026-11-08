import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  TextField,
} from "@mui/material";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";

import { login } from "../../api/authApi";
import { useAuth } from "../../context/AuthContext";
import { describeAuthError } from "../../utils/authErrors";
import { useNavigate } from "react-router-dom";

/** Practical email shape check — the backend (@IsEmail) remains authoritative. */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Client-side mirror of LoginDto (`email` @IsEmail, `password` MinLength(8)).
 * The server is still the security authority; this only stops obviously
 * invalid submits from ever leaving the browser and shows the problem next to
 * the exact field (task §7/§19).
 */
function validateLoginForm(form) {
  const errors = {};

  if (!form.email.trim()) {
    errors.email = "ایمیل را وارد کنید.";
  } else if (!EMAIL_RE.test(form.email.trim())) {
    errors.email = "فرمت ایمیل صحیح نیست.";
  }

  if (!form.password) {
    errors.password = "رمز عبور را وارد کنید.";
  } else if (form.password.length < 8) {
    errors.password = "رمز عبور باید حداقل ۸ کاراکتر باشد.";
  }

  return errors;
}

export default function LoginForm() {
  const navigate = useNavigate();

  const { loginUser, loadUser } = useAuth();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState(() => {
    try {
      const notice = sessionStorage.getItem("yara_auth_notice");
      if (notice) sessionStorage.removeItem("yara_auth_notice");
      return notice ?? "";
    } catch {
      return "";
    }
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Typing fixes the field: drop its error immediately, keep the rest.
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
    setGeneralError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return; // duplicate-submit guard

    const validationErrors = validateLoginForm(form);
    setErrors(validationErrors);
    setGeneralError("");

    // An invalid form never reaches the backend (task §7).
    if (Object.keys(validationErrors).length > 0) return;

    setLoading(true);

    try {
      const res = await login({
        email: form.email.trim(),
        password: form.password,
      });

      // ذخیره توکن‌ها در AuthContext
      loginUser(res.data);

      // دریافت اطلاعات کاربر
      const me = await loadUser();
      const mustChange =
        res.data?.must_change_password === true || me?.must_change_password === true;

      // رفتن به فضای کاری خودِ کاربر، مگر اینکه سرور اجبار تغییر رمز را
      // برگردانده باشد. بدون آن پرچم، مقصد همان «/» است.
      navigate(mustChange ? "/account/password" : "/");
    } catch (err) {
      // Central mapping: envelope code/status → Persian message. A 401 is the
      // ONE secure message (no account-existence oracle); the raw server
      // message is never rendered unchecked.
      const { field, message } = describeAuthError(err, "login");
      if (field) {
        setErrors({ [field]: message });
      } else {
        setGeneralError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      noValidate
      aria-busy={loading}
      sx={{
        width: "100%",
        mx: "auto",
        display: "flex",
        flexDirection: "column",
        gap: 2,
      }}
    >
      <TextField
        name="email"
        label="ایمیل"
        type="email"
        inputMode="email"
        autoComplete="email"
        value={form.email}
        onChange={handleChange}
        required
        fullWidth
        error={Boolean(errors.email)}
        helperText={errors.email || ""}
        inputProps={{ "aria-invalid": errors.email ? "true" : "false" }}
      />

      <TextField
        name="password"
        label="رمز عبور"
        type={showPassword ? "text" : "password"}
        autoComplete="current-password"
        value={form.password}
        onChange={handleChange}
        required
        fullWidth
        error={Boolean(errors.password)}
        helperText={errors.password || ""}
        inputProps={{ "aria-invalid": errors.password ? "true" : "false" }}
        InputProps={{
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                aria-label={showPassword ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
                onClick={() => setShowPassword((v) => !v)}
                edge="end"
                tabIndex={0}
              >
                {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
              </IconButton>
            </InputAdornment>
          ),
        }}
      />

      {generalError && (
        <Alert severity="error" role="alert">
          {generalError}
        </Alert>
      )}

      <Button type="submit" variant="contained" disabled={loading}>
        {loading ? <CircularProgress size={22} color="inherit" /> : "ورود"}
      </Button>
    </Box>
  );
}
