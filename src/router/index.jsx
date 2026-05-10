import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import LoginPage from "../pages/Login/LoginPage";
import RegisterPage from "../pages/Register/RegisterPage";

import DashboardPage from "../pages/Dashboard/PharmacistDashboard";
import PrescriptionsPage from "../pages/Prescriptions/PrescriptionsPage";
import PrescriptionCreatePage from "../pages/PrescriptionCreate/PrescriptionCreatePage";
import RefillRequestsPage from "../pages/Refill/RefillRequestsPage";
import PharmacyProfilePage from "../pages/PharmacyProfile/PharmacyProfilePage";
import PrescriptionDetailsPage from "../pages/Prescriptions/PrescriptionDetailsPage";
import UserProfilePage from "../pages/UserProfile/UserProfilePage";

import MainLayout from "../layouts/MainLayout";
import ProtectedRoute from "./PrivateRoute";

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Protected routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />

          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="prescriptions" element={<PrescriptionsPage />} />
          <Route path="prescriptions/create" element={<PrescriptionCreatePage />} />
          <Route path="prescriptions/:id" element={<PrescriptionDetailsPage />} />
          <Route path="refill-requests" element={<RefillRequestsPage />} />
          <Route path="pharmacy-profile" element={<PharmacyProfilePage />} />
          <Route path="user-profile" element={<UserProfilePage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
