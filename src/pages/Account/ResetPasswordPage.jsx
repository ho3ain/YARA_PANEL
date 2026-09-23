import { useEffect, useState } from "react";
import { Link as RouterLink, useSearchParams } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  TextField,
  Typography,
} from "@mui/material";

import { completePasswordReset } from "../../api/authApi";

const RULES = [
  { re: /.{8,}/, text: "حداقل ۸ نویسه" },
  { re: /[A-Z]/, text: "حرف بزرگ" },
  { re: /[a-z]/, text: "حرف کوچک" },
  { re: /[0-9]/, text: "رقم" },
  { re: /[\W_]/, text: "نویسهٔ خاص" },
];

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const fromLink = params.get("token");
    if (fromLink) {
      setToken(fromLink);
      window.history.replaceState(null, "", "/reset-password");
    }
  }, [params]);

  const valid =
    token.trim().length > 0 &&
    RULES.every((rule) => rule.re.test(password)) &&
    password === confirmation;

  const submit = async (event) => {
    event.preventDefault();
    if (!valid || pending) return;
    setPending(true);
    setError("");
    try {
      await completePasswordReset({
        token: token.trim(),
        password,
        password_confirmation: confirmation,
      });
      setDone(true);
      setPassword("");
      setConfirmation("");
      setToken("");
    } catch (err) {
      const status = err?.status ?? err?.response?.status;
      setError(
        status === 429
          ? "درخواست‌های زیادی ارسال شده است. کمی بعد دوباره تلاش کنید."
          : "کد بازنشانی نامعتبر است یا رمز جدید قواعد سرور را برآورده نمی‌کند.",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 480, mx: "auto", mt: 6, p: 2 }}>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        بازنشانی رمز عبور
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        کد یک‌بارمصرف را از ایمیل وارد کنید. اگر لینکی در ایمیل نبود، آدرس عمومی
        پنل روی سرور تنظیم نشده است و فقط خودِ کد کافی است.
      </Typography>
      {done ? (
        <Alert severity="success">
          رمز عوض شد و نشست‌های قبلی باطل شدند.{" "}
          <RouterLink to="/login">ورود</RouterLink>
        </Alert>
      ) : (
        <Box component="form" onSubmit={submit} sx={{ display: "grid", gap: 2 }}>
          <TextField
            label="کد بازنشانی"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            inputProps={{ "aria-label": "کد بازنشانی" }}
          />
          <TextField
            label="رمز جدید"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            inputProps={{ "aria-label": "رمز جدید بازنشانی" }}
          />
          <TextField
            label="تکرار رمز جدید"
            type="password"
            required
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            inputProps={{ "aria-label": "تکرار رمز بازنشانی" }}
          />
          {error && <Alert severity="error">{error}</Alert>}
          <Button type="submit" variant="contained" disabled={!valid || pending}>
            {pending ? "در حال ثبت…" : "ثبت رمز جدید"}
          </Button>
        </Box>
      )}
    </Box>
  );
}
