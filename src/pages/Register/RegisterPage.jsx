import RegisterForm from "../../components/auth/RegisterForm";
import AuthShell from "../../components/auth/AuthShell";
import { Link as MuiLink, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";

export default function RegisterPage() {
  return (
    <AuthShell
      panelTitle="ساخت حساب کاربری"
      panelText="ثبت‌نام داروخانه‌دار در پلتفرم سلامت یارا؛ پس از ساخت حساب، پروفایل داروخانه را کامل کنید."
      formTitle="ثبت‌نام داروخانه‌دار"
      footer={
        <Typography variant="body2" textAlign="center" mt={3} color="text.secondary">
          حساب کاربری دارید؟{" "}
          <MuiLink component={RouterLink} to="/login" fontWeight={600}>
            ورود
          </MuiLink>
          {" · "}
          <MuiLink component={RouterLink} to="/register/provider" fontWeight={600}>
            ثبتنام پزشک یا داروساز
          </MuiLink>
        </Typography>
      }
    >
      <RegisterForm role="pharmacist" />
    </AuthShell>
  );
}
