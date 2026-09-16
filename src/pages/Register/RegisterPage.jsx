import RegisterForm from "../../components/auth/RegisterForm";
import { Box, Typography } from "@mui/material";
import { Link } from "react-router-dom";

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-blue-100">

      <div className="w-full max-w-5xl grid md:grid-cols-2 bg-white/60 backdrop-blur-lg rounded-3xl shadow-xl overflow-hidden">

        {/* Left Side */}
        <div className="hidden md:flex flex-col justify-center p-12 bg-gradient-to-br from-blue-600 to-indigo-600 text-white">
          <Typography variant="h4" fontWeight="bold" mb={2}>
            ساخت حساب کاربری
          </Typography>

          <Typography variant="body1" sx={{ opacity: 0.9 }}>
            ثبت‌نام داروخانه‌دار در پلتفرم سلامت یارا؛ پس از ساخت حساب، پروفایل داروخانه را کامل کنید.
          </Typography>
        </div>

        {/* Right Side */}
        <Box className="p-10 flex flex-col justify-center">
          <Typography
            variant="h5"
            fontWeight="bold"
            textAlign="center"
            mb={4}
          >
            ثبت‌نام داروخانه‌دار
          </Typography>

          <RegisterForm role="pharmacist" />

          {/* Switch to Login */}
          <Typography
            variant="body2"
            textAlign="center"
            mt={3}
            color="text.secondary"
          >
            حساب کاربری دارید؟{" "}
            <Link
              to="/login"
              className="text-indigo-600 font-semibold hover:text-indigo-800 transition-colors"
            >
              ورود
            </Link>
          </Typography>
        </Box>
      </div>

    </div>
  );
}
