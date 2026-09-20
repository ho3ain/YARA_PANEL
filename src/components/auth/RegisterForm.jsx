import { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  LinearProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";

import { useNavigate } from "react-router-dom";

import { registerPharmacist, login } from "../../api/authApi";
import { assessPassword, PASSWORD_RULES } from "../../utils/passwordStrength";
import { describeAuthError } from "../../utils/authErrors";
import { useAuth } from "../../context/AuthContext";

/** Practical email shape check — the backend (@IsEmail) remains authoritative. */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Persian-first digits for UI counters (۱، ۲، …). */
const faNum = (n) => Number(n).toLocaleString("fa-IR");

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
    confirmPassword: "",
  });

  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [successOpen, setSuccessOpen] = useState(false);

  const assessment = useMemo(() => assessPassword(form.password), [form.password]);

  const emailValid = form.email.trim() !== "" && EMAIL_RE.test(form.email.trim());
  const phoneValid = form.phone_number.trim() !== ""; // backend requires presence only
  const confirmValid =
    form.confirmPassword !== "" && form.confirmPassword === form.password;
  // The button unlocks only when the form mirrors every backend rule (§17).
  const formValid =
    emailValid && phoneValid && assessment.allSatisfied && confirmValid;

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

  /** Final client-side pass before submit (server stays authoritative). */
  const validateRegisterForm = (current, currentAssessment) => {
    const next = {};

    if (!current.email.trim()) next.email = "ایمیل را وارد کنید.";
    else if (!EMAIL_RE.test(current.email.trim()))
      next.email = "فرمت ایمیل صحیح نیست.";

    if (!current.phone_number.trim())
      next.phone_number = "شمارهٔ موبایل را وارد کنید.";

    if (!current.password) next.password = "رمز عبور را وارد کنید.";
    else if (!currentAssessment.allSatisfied)
      next.password = "رمز عبور شرایط لازم را ندارد.";

    if (!current.confirmPassword)
      next.confirmPassword = "تکرار رمز عبور را وارد کنید.";
    else if (current.confirmPassword !== current.password)
      next.confirmPassword = "رمزهای عبور یکسان نیستند.";

    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return; // duplicate-submit guard

    const validationErrors = validateRegisterForm(form, assessment);
    setErrors(validationErrors);
    setGeneralError("");

    if (Object.keys(validationErrors).length > 0) return;

    setLoading(true);

    try {
      // Register — exactly the RegisterDto shape, nothing extra.
      await registerPharmacist({
        email: form.email.trim(),
        phone_number: form.phone_number.trim(),
        password: form.password,
      });

      // Auto Login (existing system behavior — preserved).
      const loginRes = await login({
        email: form.email.trim(),
        password: form.password,
      });

      loginUser(loginRes.data);

      await loadUser();

      setSuccessOpen(true);
    } catch (err) {
      // Central mapping: duplicate account / validation / network / 5xx all
      // become honest Persian messages; inputs are kept for correction.
      const { field, message } = describeAuthError(err, "register");
      if (field) {
        setErrors({ [field]: message });
      } else {
        setGeneralError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    setSuccessOpen(false);

    // Existing behavior preserved: registration auto-logs-in, then the user
    // completes the pharmacy profile (license lives there per OPS-072).
    navigate("/user-profile");
  };

  return (
    <>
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
          name="phone_number"
          label="شمارهٔ موبایل"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          dir="ltr"
          value={form.phone_number}
          onChange={handleChange}
          required
          fullWidth
          error={Boolean(errors.phone_number)}
          helperText={
            errors.phone_number ||
            "با کد کشور؛ مانند ‎+989123456789"
          }
          inputProps={{ "aria-invalid": errors.phone_number ? "true" : "false" }}
        />

        <TextField
          name="password"
          label="رمز عبور"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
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

        {/* Live password criteria — mirrors the five RegisterDto rules exactly */}
        {form.password !== "" && (
          <Box aria-live="polite">
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
              <LinearProgress
                variant="determinate"
                value={(assessment.passed / assessment.total) * 100}
                sx={{
                  flexGrow: 1,
                  height: 6,
                  borderRadius: 3,
                  bgcolor: "divider",
                  "& .MuiLinearProgress-bar": {
                    bgcolor: assessment.level.color,
                    borderRadius: 3,
                  },
                }}
              />
              <Typography
                variant="caption"
                sx={{ color: assessment.level.color, minWidth: 84, textAlign: "center" }}
              >
                {assessment.level.label} · {faNum(assessment.passed)} از {faNum(assessment.total)}
              </Typography>
            </Stack>

            <List dense sx={{ py: 0 }}>
              {PASSWORD_RULES.map((rule) => {
                const ok = assessment.rules[rule.id];
                return (
                  <ListItem key={rule.id} sx={{ py: 0.25 }}>
                    <ListItemIcon sx={{ minWidth: 30 }}>
                      {ok ? (
                        <CheckIcon fontSize="small" color="success" />
                      ) : (
                        <CloseIcon fontSize="small" color="error" />
                      )}
                    </ListItemIcon>
                    <ListItemText
                      primary={rule.label}
                      primaryTypographyProps={{
                        variant: "caption",
                        color: ok ? "success.main" : "text.secondary",
                      }}
                    />
                  </ListItem>
                );
              })}
            </List>
          </Box>
        )}

        <TextField
          name="confirmPassword"
          label="تکرار رمز عبور"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={handleChange}
          required
          fullWidth
          error={Boolean(errors.confirmPassword)}
          helperText={errors.confirmPassword || ""}
          inputProps={{ "aria-invalid": errors.confirmPassword ? "true" : "false" }}
        />

        {generalError && (
          <Alert severity="error" role="alert">
            {generalError}
          </Alert>
        )}

        <Button
          type="submit"
          variant="contained"
          disabled={loading || !formValid}
        >
          {loading ? (
            <CircularProgress size={24} color="inherit" />
          ) : (
            "ایجاد حساب"
          )}
        </Button>
      </Box>

      <Dialog open={successOpen} onClose={handleContinue}>
        <DialogTitle>ثبت‌نام با موفقیت انجام شد</DialogTitle>

        <DialogContent>
          <Typography>
            حساب داروخانه‌دار شما ساخته شد. برای تکمیل اطلاعات و ثبت شمارهٔ
            پروانه به پروفایل داروخانه بروید.
          </Typography>
        </DialogContent>

        <DialogActions>
          <Button onClick={handleContinue} variant="contained">
            ادامه و تکمیل پروفایل
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
