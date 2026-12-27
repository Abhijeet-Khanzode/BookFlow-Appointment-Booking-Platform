import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { BusinessProvider } from "./context/BusinessContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { BusinessGate } from "./components/BusinessGate";
import { DashboardLayout } from "./layouts/DashboardLayout";

import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import OnboardingPage from "./pages/OnboardingPage";
import DashboardPage from "./pages/DashboardPage";
import AppointmentsPage from "./pages/AppointmentsPage";
import CustomersPage from "./pages/CustomersPage";
import ServicesPage from "./pages/ServicesPage";
import StaffPage from "./pages/StaffPage";
import SettingsPage from "./pages/SettingsPage";
import CustomerHomePage from "./pages/CustomerHomePage";
import LiveQueuePage from "./pages/LiveQueuePage";

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === "customer" ? "/app/home" : "/app/dashboard"} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <BusinessProvider>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route
              path="/app/onboarding"
              element={
                <ProtectedRoute allowRoles={["business_owner"]}>
                  <OnboardingPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/app/home"
              element={
                <ProtectedRoute allowRoles={["customer"]}>
                  <CustomerHomePage />
                </ProtectedRoute>
              }
            />

            <Route
              element={
                <ProtectedRoute allowRoles={["business_owner", "staff"]}>
                  <BusinessGate />
                </ProtectedRoute>
              }
            >
              <Route element={<DashboardLayout />}>
                <Route path="/app/dashboard" element={<DashboardPage />} />
                <Route path="/app/queue" element={<LiveQueuePage />} />
                <Route path="/app/appointments" element={<AppointmentsPage />} />
                <Route path="/app/customers" element={<CustomersPage />} />
                <Route path="/app/services" element={<ServicesPage />} />
                <Route
                  path="/app/staff"
                  element={
                    <ProtectedRoute allowRoles={["business_owner"]}>
                      <StaffPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/app/settings"
                  element={
                    <ProtectedRoute allowRoles={["business_owner"]}>
                      <SettingsPage />
                    </ProtectedRoute>
                  }
                />
              </Route>
            </Route>

            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </BusinessProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
