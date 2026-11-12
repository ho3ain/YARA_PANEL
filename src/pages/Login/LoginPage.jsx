import LoginForm from "../../components/auth/LoginForm";
import AuthShell from "../../components/auth/AuthShell";
import { Link as MuiLink, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";

export default function LoginPage() {
  return (
    <AuthShell
      panelTitle="به پنل عملیات خوش آمدید"
      panelText="ورود کارکنان به فضای کاری خودشان: مدیریت پلتفرم، پشتیبانی، داروخانه و پزشک."
      formTitle="ورود به حساب کاربری"
      footer={
        <Typography variant="body2" textAlign="center" mt={3} color="text.secondary">
          حساب کاربری ندارید؟{" "}
          <MuiLink component={RouterLink} to="/register" fontWeight={600}>
            ساخت حساب کاربری
          </MuiLink>
          {" · "}
          <MuiLink component={RouterLink} to="/register/provider" fontWeight={600}>ثبتنام پزشک یا داروساز</MuiLink>
          {" · "}
          <MuiLink component={RouterLink} to="/reset-password" fontWeight={600}>
            بازنشانی با کد
          </MuiLink>
        </Typography>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
