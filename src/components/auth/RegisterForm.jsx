import { useState } from "react";
import {
  TextField,
  Button,
  Box,
  Typography,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";

import { useNavigate } from "react-router-dom";

import { registerPharmacist, login } from "../../api/authApi";
import { validatePassword } from "../../utils/passwordStrength";
import { useAuth } from "../../context/AuthContext";

export default function RegisterForm() {

  const navigate = useNavigate();

  const { loginUser, loadUser } = useAuth();

  const [form, setForm] = useState({
    email: "",
    phone_number: "",
    password: "",
    license_number: "",
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const [successOpen, setSuccessOpen] = useState(false);

  const [passwordCheck, setPasswordCheck] =
    useState(validatePassword(""));

  const handleChange = (e) => {

    const { name, value } = e.target;

    setForm({
      ...form,
      [name]: value,
    });

    if (name === "password") {

      const result = validatePassword(value);

      setPasswordCheck(result);

      setErrors((prev) => ({
        ...prev,
        password:
          result.strength === "Weak"
            ? "Password is too weak"
            : "",
      }));
    }
  };

  const handleSubmit = async (e) => {

    e.preventDefault();

    setLoading(true);
    setErrors({});

    try {

      // ✅ Register
      await registerPharmacist(form);

      // ✅ Auto Login
      const loginRes = await login({
        email: form.email,
        password: form.password,
      });

      // ✅ ذخیره توکن
      loginUser(loginRes.data);

      // ✅ load user
      await loadUser();

      // ✅ popup
      setSuccessOpen(true);

    } catch (err) {

      const msg =
        err?.response?.data?.message ||
        "Registration failed";

      setErrors({ general: msg });

    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {

    setSuccessOpen(false);

    navigate("/user-profile");
  };

  return (
    <>
      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{
          width: "100%",
          maxWidth: 380,
          mx: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 2,
        }}
      >

        <TextField
          name="email"
          label="Email"
          value={form.email}
          onChange={handleChange}
          required
          fullWidth
        />

        <TextField
          name="phone_number"
          label="Phone Number"
          value={form.phone_number}
          onChange={handleChange}
          required
          fullWidth
        />

        <TextField
          name="license_number"
          label="Pharmacy License Number"
          value={form.license_number}
          onChange={handleChange}
          required
          fullWidth
        />

        <TextField
          name="password"
          label="Password"
          type="password"
          value={form.password}
          onChange={handleChange}
          required
          fullWidth
          error={Boolean(errors.password)}
          helperText={errors.password}
        />

        {errors.general && (
          <Typography
            color="error"
            variant="body2"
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
            ? <CircularProgress size={24} color="inherit" />
            : "Create Account"}
        </Button>

      </Box>

      <Dialog open={successOpen} onClose={handleContinue}>

        <DialogTitle>
          Registration Successful 🎉
        </DialogTitle>

        <DialogContent>
          <Typography>
            Your pharmacist account has been created successfully.
          </Typography>
        </DialogContent>

        <DialogActions>
          <Button
            onClick={handleContinue}
            variant="contained"
          >
            Continue to Dashboard
          </Button>
        </DialogActions>

      </Dialog>
    </>
  );
}
