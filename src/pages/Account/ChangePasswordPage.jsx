import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  TextField,
  Typography,
} from "@mui/material";

import { changePassword } from "../../api/authApi";
import { useAuth } from "../../context/AuthContext";

const RULES = [
  { re: /.{8,}/, text: "حداقل ۸ نویسه" },
  { re: /[A-Z]/, text: "حرف بزرگ" },
  { re: /[a-z]/, text: "حرف کوچک" },
  { re: /[0-9]/, text: "رقم" },
  { re: /[\W_]/, text: "نویسهٔ خاص" },
];

export default function ChangePasswordPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    current_password: "",
    password: "",
    password_confirmation: "",
  });
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const valid =
    form.current_password.length > 0 &&
    RULES.every((rule) => rule.re.test(form.password)) &&
    form.password === form.password_confirmation &&
    form.password !== form.current_password;

  const submit = async (event) => {
    event.preventDefault();
    if (!valid || pending) return;
    setPending(true);
    setError("");
    try {
      await changePassword(form);
      logout();
      navigate("/login", { replace: true });
    } catch (err) {
      const status = err?.status ?? err?.response?.status;
      setError(
        status === 401
          ? "رمز فعلی صحیح نیست."
          : status === 400
            ? "رمز جدید قواعد سرور را برآورده نمی‌کند یا با تکرار آن یکسان نیست."
            : "تغییر رمز ناموفق بود. رمز قبلی نمایش داده نمی‌شود.",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <Box component="form" onSubmit={submit} sx={{ maxWidth: 480, display: "grid", gap: 2 }}>
      <Typography variant="h5" fontWeight={700}>
        تغییر رمز عبور
      </Typography>
      {user?.must_change_password === true && (
        <Alert severity="warning">
          سرور ورود را تا تغییر رمز کامل نمی‌داند. تا آن زمان بقیهٔ پنل باز نمی‌شود.
        </Alert>
      )}
      <TextField
        label="رمز فعلی"
        type="password"
        required
        value={form.current_password}
        onChange={(e) => setForm({ ...form, current_password: e.target.value })}
        inputProps={{ "aria-label": "رمز فعلی" }}
      />
      <TextField
        label="رمز جدید"
        type="password"
        required
        value={form.password}
        onChange={(e) => setForm({ ...form, password: e.target.value })}
        inputProps={{ "aria-label": "رمز جدید" }}
        helperText={RULES.filter((rule) => !rule.re.test(form.password))
          .map((rule) => rule.text)
          .join("، ")}
      />
      <TextField
        label="تکرار رمز جدید"
        type="password"
        required
        value={form.password_confirmation}
        onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })}
        inputProps={{ "aria-label": "تکرار رمز جدید" }}
      />
      {error && <Alert severity="error">{error}</Alert>}
      <Button type="submit" variant="contained" disabled={!valid || pending}>
        {pending ? "در حال ثبت…" : "ثبت رمز جدید"}
      </Button>
    </Box>
  );
}
