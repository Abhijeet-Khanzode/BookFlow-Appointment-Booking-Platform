import { useState, useEffect } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useBusiness } from "../context/BusinessContext";
import { authApi, appointmentApi } from "../api/resources";
import { Button, Input } from "../components/ui";

import { BusinessOnboardingTourModal } from "../components/BusinessOnboardingTourModal";

const NAV_ITEMS = [
  { to: "/app/dashboard", label: "Dashboard", icon: "grid" },
  { to: "/app/queue", label: "Live Queue", icon: "queue" },
  { to: "/app/appointments", label: "Appointments", icon: "calendar" },
  { to: "/app/customers", label: "Customers", icon: "users" },
  { to: "/app/services", label: "Services", icon: "tag" },
  { to: "/app/staff", label: "Staff", icon: "badge", ownerOnly: true },
  { to: "/app/settings", label: "Settings", icon: "gear", ownerOnly: true },
];

function Icon({ name, className = "h-5 w-5" }) {
  const paths = {
    grid: "M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h6v6h-6v-6Z",
    queue: "M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2M9 5h6m-6 4h6m-6 4h6m-6 4h4",
    calendar: "M7 3v3M17 3v3M4 8h16M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z",
    users: "M17 21v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm8 14v-1a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
    tag: "M20.59 13.41 11 3.83A2 2 0 0 0 9.59 3.17L4 3v5.59a2 2 0 0 0 .59 1.41l9.58 9.59a2 2 0 0 0 2.83 0l3.59-3.59a2 2 0 0 0 0-2.83ZM7.5 7.5h.01",
    badge: "M12 15a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-6 6 2-5.5M18 21l-2-5.5",
    gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 1-.15 1.5l2.05 1.6-2 3.46-2.42-.98a7.5 7.5 0 0 1-2.6 1.5L14 22h-4l-.28-2.92a7.5 7.5 0 0 1-2.6-1.5l-2.42.98-2-3.46 2.05-1.6a7.4 7.4 0 0 1 0-3l-2.05-1.6 2-3.46 2.42.98a7.5 7.5 0 0 1 2.6-1.5L10 2h4l.28 2.92a7.5 7.5 0 0 1 2.6 1.5l2.42-.98 2 3.46-2.05 1.6c.1.49.15.99.15 1.5Z",
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={paths[name]} />
    </svg>
  );
}

function ChangePasswordModal({ isOpen, onClose, onSuccessLogout }) {
  const [form, setForm] = useState({ current_password: "", new_password: "", confirm_password: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.new_password !== form.confirm_password) {
      setError("New passwords do not match.");
      return;
    }

    if (form.new_password.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      await authApi.changePassword({
        current_password: form.current_password,
        new_password: form.new_password,
      });
      onSuccessLogout();
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      let msg = err.response?.data?.detail;
      if (Array.isArray(apiErrors) && apiErrors.length > 0) {
        msg = apiErrors.map((e) => e.msg).join(", ");
      }
      setError(msg || "Failed to update password. Please check your current password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-2xl border border-dusk-100 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-dusk-100 pb-3 mb-4">
          <h2 className="font-display text-lg font-bold text-ink">🔒 Update Password</h2>
          <button onClick={onClose} className="text-dusk-400 hover:text-ink text-xl font-bold">
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="Current Password"
            type="password"
            required
            value={form.current_password}
            onChange={(e) => setForm({ ...form, current_password: e.target.value })}
            placeholder="Enter current password"
          />

          <Input
            label="New Password"
            type="password"
            required
            minLength={8}
            value={form.new_password}
            onChange={(e) => setForm({ ...form, new_password: e.target.value })}
            placeholder="At least 8 characters"
          />

          <Input
            label="Confirm New Password"
            type="password"
            required
            minLength={8}
            value={form.confirm_password}
            onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
            placeholder="Re-enter new password"
          />

          {error && <p className="text-sm text-clay-500 font-medium">{error}</p>}

          <p className="text-xs text-dusk-400 italic">
            🔒 Updating your password will automatically log you out from all devices for security.
          </p>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-dusk-100">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting} variant="primary">
              {submitting ? "Updating..." : "Update Password & Sign Out"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const { business } = useBusiness();
  const navigate = useNavigate();
  const isOwner = user?.role === "business_owner";
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [hasPendingAppointments, setHasPendingAppointments] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (isOwner && business?.id) {
      const tourKey = `bookflow_tour_seen_${business.id}`;
      const hasSeen = localStorage.getItem(tourKey);
      if (!hasSeen) {
        setTourOpen(true);
      }
    }
  }, [isOwner, business?.id]);

  const handleCloseTour = () => {
    if (business?.id) {
      localStorage.setItem(`bookflow_tour_seen_${business.id}`, "true");
    }
    setTourOpen(false);
  };

  const checkPendingAppointments = async () => {
    try {
      const { data } = await appointmentApi.list({ status: "pending" });
      setHasPendingAppointments(Array.isArray(data) && data.length > 0);
    } catch {
      // Ignore background error
    }
  };

  useEffect(() => {
    checkPendingAppointments();
    const interval = setInterval(checkPendingAppointments, 2000);
    return () => clearInterval(interval);
  }, []);

  const handlePasswordUpdatedLogout = () => {
    alert("Password updated successfully! For security, you have been logged out from all devices. Please sign in with your new password.");
    logout();
    navigate("/login", { replace: true });
  };

  const navList = NAV_ITEMS.filter((item) => !item.ownerOnly || isOwner);

  return (
    <div className="flex min-h-screen bg-paper pb-16 md:pb-0">
      {/* Desktop Sidebar Navigation */}
      <aside className="hidden w-64 flex-col border-r border-dusk-100 bg-white px-4 py-6 md:flex">
        <div className="mb-6 rounded-xl bg-gradient-to-br from-dusk-50 via-white to-sage-50/30 p-3 border border-dusk-100 shadow-xs" data-tour="brand-logo">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-dusk-500 font-display text-sm font-bold text-white shadow-xs">
              B
            </div>
            <span className="font-display text-lg font-semibold text-ink">BookFlow</span>
          </div>

          {business && (
            <div className="rounded-lg bg-white p-2.5 border border-dusk-200/70 shadow-2xs">
              <div className="truncate text-sm font-bold text-ink">{business.name}</div>
              <div className="truncate text-xs font-medium text-dusk-500 capitalize">{business.business_type?.replace("_", " ")}</div>
            </div>
          )}
        </div>

        <nav className="flex flex-1 flex-col gap-1">
          {navList.map((item) => {
            const tourKey = `nav-${item.to.replace("/app/", "")}`;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                data-tour={tourKey}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive ? "bg-dusk-500 text-white shadow-xs" : "text-ink-soft hover:bg-dusk-50"
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  <Icon name={item.icon} />
                  {item.label}
                </div>
                {item.to === "/app/appointments" && hasPendingAppointments && (
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-dusk-100 pt-4" data-tour="user-profile">
          <div className="mb-1 truncate px-2 text-sm font-semibold text-ink">{user?.full_name}</div>
          <div className="mb-3 truncate px-2 text-xs capitalize text-dusk-400 font-medium">{user?.role?.replace("_", " ")}</div>
          <button
            onClick={() => setChangePasswordOpen(true)}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-dusk-600 hover:bg-dusk-50 hover:text-ink mb-1 transition-colors"
          >
            🔒 Update Password
          </button>
          <button
            onClick={logout}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-dusk-500 hover:bg-dusk-50 hover:text-clay-600 transition-colors"
          >
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-dusk-900/60 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative flex w-4/5 max-w-xs flex-col bg-white p-5 shadow-2xl z-10">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-dusk-500 font-display text-sm font-bold text-white">
                  B
                </div>
                <span className="font-display text-lg font-semibold text-ink">BookFlow</span>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 text-dusk-400 hover:text-ink text-lg font-bold"
              >
                ✕
              </button>
            </div>

            {business && (
              <div className="mb-4 rounded-lg bg-dusk-50 p-3">
                <div className="truncate text-sm font-semibold text-ink">{business.name}</div>
                <div className="truncate text-xs capitalize text-dusk-500">{business.business_type?.replace("_", " ")}</div>
              </div>
            )}

            <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
              {navList.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive ? "bg-dusk-500 text-white" : "text-ink-soft hover:bg-dusk-50"
                    }`
                  }
                >
                  <div className="flex items-center gap-3">
                    <Icon name={item.icon} />
                    {item.label}
                  </div>
                  {item.to === "/app/appointments" && hasPendingAppointments && (
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
                    </span>
                  )}
                </NavLink>
              ))}
            </nav>

            <div className="border-t border-dusk-100 pt-4 mt-auto">
              <div className="mb-1 truncate text-sm font-medium text-ink">{user?.full_name}</div>
              <div className="mb-3 truncate text-xs capitalize text-dusk-400">{user?.role?.replace("_", " ")}</div>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setChangePasswordOpen(true);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-dusk-600 hover:bg-dusk-50 mb-1"
              >
                🔒 Update Password
              </button>
              <button
                onClick={logout}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-clay-600 hover:bg-clay-50"
              >
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Sticky Top Header Bar */}
        <header className="flex items-center justify-between border-b border-dusk-100 bg-white px-4 py-3 md:px-6 md:py-3.5 shadow-sm sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 text-dusk-700 hover:bg-dusk-50 rounded-lg text-lg leading-none border border-dusk-200"
              aria-label="Open mobile navigation menu"
            >
              ☰
            </button>
            <span className="font-display text-lg font-semibold text-ink md:hidden">BookFlow</span>
            {business && (
              <span className="hidden md:inline-block text-xs font-semibold text-dusk-600 bg-dusk-50 px-2.5 py-1 rounded-md border border-dusk-100">
                🏢 {business.name}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-sm font-semibold text-ink">{user?.full_name}</div>
              <div className="text-xs text-dusk-400 capitalize">{user?.role?.replace("_", " ")}</div>
            </div>

            {isOwner && (
              <Button
                variant="outline"
                onClick={() => setTourOpen(true)}
                className="py-1.5 px-2.5 text-xs flex items-center gap-1 border-dusk-200 text-dusk-700 hover:bg-dusk-50"
                title="Replay Business Owner Onboarding Tour"
              >
                ❓ <span className="hidden sm:inline">Guided Tour</span>
              </Button>
            )}

            <Button
              variant="outline"
              onClick={() => setChangePasswordOpen(true)}
              className="py-1.5 px-2.5 text-xs flex items-center gap-1 border-dusk-200 text-dusk-700 hover:bg-dusk-50"
            >
              🔒 <span className="hidden sm:inline">Update Password</span>
            </Button>

            <Button
              variant="outline"
              onClick={logout}
              className="py-1.5 px-2.5 text-xs text-clay-600 border-clay-200 hover:bg-clay-50 font-medium"
            >
              <span className="hidden sm:inline">Sign out</span>
              <span className="sm:hidden">Exit</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 px-3 py-4 md:px-8 md:py-8">
          <Outlet context={{ openChangePassword: () => setChangePasswordOpen(true) }} />
        </main>
      </div>

      {/* Floating Mobile Bottom Quick-Nav Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-dusk-100 bg-white/95 backdrop-blur-md px-2 py-1.5 md:hidden shadow-lg">
        {navList.slice(0, 5).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `relative flex flex-col items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-medium transition-colors ${
                isActive ? "text-dusk-900 font-bold" : "text-dusk-400 hover:text-dusk-700"
              }`
            }
          >
            <Icon name={item.icon} className="h-5 w-5" />
            <span>{item.label}</span>
            {item.to === "/app/appointments" && hasPendingAppointments && (
              <span className="absolute top-1 right-2 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
              </span>
            )}
          </NavLink>
        ))}
      </div>

      <ChangePasswordModal
        isOpen={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
        onSuccessLogout={handlePasswordUpdatedLogout}
      />

      <BusinessOnboardingTourModal
        isOpen={tourOpen}
        onClose={handleCloseTour}
        userName={user?.full_name}
        businessName={business?.name}
      />
    </div>
  );
}
