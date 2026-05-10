import LoginForm from "../../components/auth/LoginForm";
import { Box, Typography } from "@mui/material";
import { Link } from "react-router-dom";

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-100">

      <div className="w-full max-w-5xl grid md:grid-cols-2 bg-white/60 backdrop-blur-lg rounded-3xl shadow-xl overflow-hidden">

        {/* Left Side */}
        <div className="hidden md:flex flex-col justify-center p-12 bg-gradient-to-br from-indigo-500 to-blue-600 text-white">
          <Typography variant="h4" fontWeight="bold" mb={2}>
            Welcome Back
          </Typography>

          <Typography variant="body1" sx={{ opacity: 0.9 }}>
            Access your pharmacist dashboard and manage your pharmacy easily.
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
            Sign in to your account
          </Typography>

          <LoginForm />

          {/* Switch to Register */}
          <Typography
            variant="body2"
            textAlign="center"
            mt={3}
            color="text.secondary"
          >
            Don&apos;t have an account?{" "}
            <Link
              to="/register"
              className="text-indigo-600 font-semibold hover:text-indigo-800 transition-colors"
            >
              Create account
            </Link>
          </Typography>
        </Box>
      </div>

    </div>
  );
}
