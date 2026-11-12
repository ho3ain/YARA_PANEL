import { useMemo, useState } from "react";
import { Alert, Box, Button, MenuItem, Stack, TextField, Typography, Link as MuiLink } from "@mui/material";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { login, registerProvider } from "../../api/authApi";
import { assessPassword } from "../../utils/passwordStrength";
import { describeAuthError } from "../../utils/authErrors";
import AuthShell from "../../components/auth/AuthShell";

const empty = { provider_type: "doctor", email: "", phone_number: "", password: "", confirmPassword: "" };
export default function ProviderRegisterPage() {
  const navigate = useNavigate();
  const { loginUser, loadUser } = useAuth();
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const password = useMemo(() => assessPassword(form.password), [form.password]);
  const valid = form.email.trim().includes("@") && form.phone_number.trim() && password.allSatisfied && form.confirmPassword === form.password && !!form.confirmPassword;
  const field = (key) => ({ value: form[key], onChange: (e) => { setForm((d) => ({ ...d, [key]: e.target.value })); setError(""); }, disabled: busy });
  const submit = async (e) => {
    e.preventDefault(); if (busy || !valid) return;
    setBusy(true); setError(""); setDone(false);
    try {
      await registerProvider({ provider_type: form.provider_type, email: form.email.trim(), phone_number: form.phone_number.trim(), password: form.password });
      const loginRes = await login({ email: form.email.trim(), password: form.password });
      loginUser(loginRes.data); await loadUser(); setDone(true);
      navigate(form.provider_type === "doctor" ? "/doctor/provider-onboarding" : "/pharmacy/provider-onboarding", { replace: true });
    } catch (cause) {
      const { message } = describeAuthError(cause, "register"); setError(message);
    } finally { setBusy(false); }
  };
  return <AuthShell panelTitle="ثبتنام حرفهای" panelText="ثبتنام پزشک و داروساز فقط در پنل وب انجام میشود. ساخت حساب به معنی تأیید صلاحیت یا مجوز ارائه خدمت نیست." formTitle="ساخت حساب حرفهای" footer={<Typography variant="body2" textAlign="center" mt={3}>حساب دارید؟ <MuiLink component={RouterLink} to="/login">ورود</MuiLink></Typography>}>
    <Box component="form" onSubmit={submit} noValidate aria-busy={busy}><Stack spacing={2}>
      {error && <Alert severity="error">{error}</Alert>}{done && <Alert severity="success">حساب ساخته شد؛ در حال انتقال به تکمیل پرونده.</Alert>}
      <TextField label="نوع ارائهدهنده" select required {...field("provider_type")}><MenuItem value="doctor">پزشک</MenuItem><MenuItem value="pharmacist">داروساز</MenuItem></TextField>
      <TextField label="ایمیل" type="email" required {...field("email")} />
      <TextField label="شماره موبایل" type="tel" dir="ltr" required {...field("phone_number")} helperText="با کد کشور؛ مانند ‎+989123456789" />
      <TextField label="رمز عبور" type="password" required {...field("password")} helperText="حداقل ۸ نویسه، حرف بزرگ و کوچک، عدد و نویسه ویژه" />
      <TextField label="تکرار رمز عبور" type="password" required {...field("confirmPassword")} error={!!form.confirmPassword && form.confirmPassword !== form.password} helperText={form.confirmPassword && form.confirmPassword !== form.password ? "رمزها یکسان نیستند." : ""} />
      <Button type="submit" variant="contained" disabled={busy || !valid}>ساخت حساب و ادامه ثبتنام</Button>
      <Typography variant="caption">پس از ساخت حساب، مدارک و ادعاهای حرفهای در پرونده خصوصی بررسی میشوند. انتشار نمایه عمومی نیازمند رضایت صریح و صلاحیت جاری است.</Typography>
    </Stack></Box>
  </AuthShell>;
}
