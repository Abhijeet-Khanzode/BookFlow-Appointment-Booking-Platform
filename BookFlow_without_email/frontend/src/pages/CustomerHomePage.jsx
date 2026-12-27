import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { customerPortalApi, authApi, queueApi } from "../api/resources";
import { Card, Button, Input, Select, Textarea, Spinner, Badge, EmptyState } from "../components/ui";
import { StatusBadge } from "../components/appointment-ui";
import { soundFx } from "../utils/audio";
import NotificationToast from "../components/NotificationToast";
import { CustomerOnboardingTourModal } from "../components/CustomerOnboardingTourModal";

function StatCard({ label, value, tone = "text-ink" }) {
  return (
    <Card className="p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-dusk-400">{label}</div>
      <div className={`mt-1 font-display text-2xl font-semibold ${tone}`}>{value}</div>
    </Card>
  );
}

function WorkingHoursBadge({ hours }) {
  if (!hours) return <span className="text-dusk-400">Hours not specified</span>;
  const dayLabels = { monday: "Mon", tuesday: "Tue", wednesday: "Wed", thursday: "Thu", friday: "Fri", saturday: "Sat", sunday: "Sun" };
  const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-1 text-[11px] text-dusk-600 bg-dusk-50/70 p-2.5 rounded-lg border border-dusk-100/60">
      {days.map((day) => {
        const info = hours[day];
        const isClosed = !info || info.closed;
        return (
          <div key={day} className="flex items-center justify-between gap-1">
            <span className="font-semibold text-ink-soft">{dayLabels[day]}:</span>
            {isClosed ? (
              <span className="text-clay-500 font-medium">Closed</span>
            ) : (
              <span>{info.open}-{info.close}</span>
            )}
          </div>
        );
      })}
    </div>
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

function CustomerLiveTokenTrackCard({ appointment, customerId, setToast, onRefreshAppointments }) {
  const [tokenData, setTokenData] = useState(null);
  const [notifOpted, setNotifOpted] = useState(true);
  const [notifMsg, setNotifMsg] = useState("");
  const prevQueueStatusRef = useRef(null);

  const fetchPosition = async () => {
    try {
      const { data } = await queueApi.getMyPosition(appointment.id);
      if (
        prevQueueStatusRef.current !== null &&
        data.queue_status !== prevQueueStatusRef.current
      ) {
        if (data.queue_status === "called" || data.queue_status === "in_progress") {
          soundFx.playChime();
          if (setToast) {
            setToast({
              type: "chime",
              title: "It's Your Turn!",
              message: `Token #${data.token_number} has been called at ${appointment.business_name || "the desk"}!`,
            });
          }
        } else if (data.queue_status === "done") {
          soundFx.playSuccess();
          if (setToast) {
            setToast({
              type: "success",
              title: "Consultation Completed",
              message: `Your appointment with ${appointment.business_name || "the service"} is complete!`,
            });
          }
          if (onRefreshAppointments) onRefreshAppointments();
        } else if (data.queue_status === "skipped") {
          soundFx.playAlert();
          if (setToast) {
            setToast({
              type: "alert",
              title: "Appointment Skipped",
              message: `Your appointment with ${appointment.business_name || "the service"} was skipped by the business desk.`,
            });
          }
          if (onRefreshAppointments) onRefreshAppointments();
        }
      }
      prevQueueStatusRef.current = data.queue_status;
      setTokenData(data);
    } catch {
      // Ignore background errors
    }
  };

  useEffect(() => {
    fetchPosition();
    const interval = setInterval(fetchPosition, 2000); // Auto-refresh live status every 2 seconds
    return () => clearInterval(interval);
  }, [appointment.id]);

  const handleToggleNotification = async () => {
    const nextVal = !notifOpted;
    setNotifOpted(nextVal);
    try {
      const { data } = await queueApi.setNotificationPreference(
        customerId,
        appointment.business_id,
        nextVal
      );
      setNotifMsg(data.message);
      setTimeout(() => setNotifMsg(""), 3000);
    } catch {
      setNotifMsg("Preference saved");
    }
  };

  if (!tokenData || tokenData.queue_status === "done" || tokenData.queue_status === "skipped") {
    return null;
  }

  const renderStaffStatusPill = (st) => {
    const rawStatus = st.current_status || st.staff_status || "";
    const status = String(typeof rawStatus === "object" ? rawStatus.value : rawStatus).toLowerCase();
    const delay = st.delay_minutes || 0;
    const note = st.status_note;

    switch (status) {
      case "available":
        return <span className="text-sage-700 font-semibold bg-sage-50 px-2 py-0.5 rounded-md border border-sage-200 text-[11px]">🟢 Available</span>;
      case "delayed":
        return (
          <span className="text-ember-700 font-semibold bg-ember-50 px-2 py-0.5 rounded-md border border-ember-200 text-[11px]">
            ⚠️ Delayed (+{delay}m) {note ? `- ${note}` : ""}
          </span>
        );
      case "on_break":
        return <span className="text-dusk-700 font-semibold bg-dusk-100 px-2 py-0.5 rounded-md border border-dusk-200 text-[11px]">☕ On Break</span>;
      case "offline":
        return <span className="text-clay-700 font-semibold bg-clay-50 px-2 py-0.5 rounded-md border border-clay-200 text-[11px]">🔴 Offline</span>;
      default:
        return <span className="text-dusk-600 font-medium bg-dusk-50 px-2 py-0.5 rounded-md border border-dusk-200 text-[11px]">Not Started</span>;
    }
  };

  return (
    <Card className="p-5 bg-gradient-to-br from-white via-dusk-50/40 to-sage-50/20 border border-sage-200 shadow-md mb-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-dusk-100 pb-3">
        <div className="flex items-center gap-2">
          <span className="font-display text-base font-bold text-ink">🎟️ Live Token & Queue Track</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-sage-50 px-2 py-0.5 text-[11px] font-semibold text-sage-700 border border-sage-200">
            <span className="h-2 w-2 rounded-full bg-sage-500 animate-ping" /> ● Auto-Syncing (2s)
          </span>
        </div>
        <div className="text-xs text-dusk-500 font-medium">
          {appointment.business_name} • {appointment.service_name}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mt-4 text-center">
        {/* Your Token */}
        <div className="bg-white p-3.5 rounded-xl border border-dusk-100 shadow-sm flex flex-col justify-between">
          <div className="text-[11px] font-medium uppercase tracking-wider text-dusk-400">Your Token</div>
          <div className="font-display text-3xl font-extrabold text-blue-600 my-1">
            {tokenData.token_number ? `#${tokenData.token_number}` : "Not Checked In"}
          </div>
          <div className="text-[10px] text-dusk-400 capitalize">{tokenData.queue_status}</div>
        </div>

        {/* Currently Serving */}
        <div className="bg-white p-3.5 rounded-xl border border-dusk-100 shadow-sm flex flex-col justify-between">
          <div className="text-[11px] font-medium uppercase tracking-wider text-dusk-400">Now Serving</div>
          <div className="font-display text-3xl font-extrabold text-ink my-1">
            {tokenData.currently_serving_token ? `#${tokenData.currently_serving_token}` : "—"}
          </div>
          <div className="text-[10px] text-dusk-400">At Business Desk</div>
        </div>

        {/* Patients Ahead */}
        <div className="bg-white p-3.5 rounded-xl border border-dusk-100 shadow-sm flex flex-col justify-between">
          <div className="text-[11px] font-medium uppercase tracking-wider text-dusk-400">Ahead of You</div>
          <div className="font-display text-3xl font-extrabold text-sage-700 my-1">
            {tokenData.my_position} <span className="text-xs font-normal text-dusk-500">patients</span>
          </div>
          <div className="text-[10px] text-dusk-400">In waiting queue</div>
        </div>

        {/* Estimated Wait */}
        <div className="bg-white p-3.5 rounded-xl border border-dusk-100 shadow-sm flex flex-col justify-between">
          <div className="text-[11px] font-medium uppercase tracking-wider text-dusk-400">Est. Wait Time</div>
          <div className="font-display text-3xl font-extrabold text-ember-700 my-1">
            ~{tokenData.estimated_wait_minutes} <span className="text-xs font-normal text-dusk-500">min</span>
          </div>
          <div className="text-[10px] text-dusk-400">Based on live pace</div>
        </div>
      </div>

      {/* Staff Status Row & Notification Opt-In */}
      <div className="mt-4 pt-3 border-t border-dusk-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <div className="flex flex-col gap-1.5 w-full sm:w-auto">
          <div className="font-semibold text-ink-soft">Staff Status:</div>
          <div className="flex flex-wrap items-center gap-2">
            {tokenData.all_staff_statuses && tokenData.all_staff_statuses.length > 0 ? (
              tokenData.all_staff_statuses.map((st) => (
                <div key={st.staff_id} className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-dusk-200 shadow-xs">
                  <span className="font-medium text-ink">{st.staff_name}</span>
                  {renderStaffStatusPill(st)}
                </div>
              ))
            ) : (
              <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-dusk-200 shadow-xs">
                <span className="font-medium text-ink">{tokenData.staff_name || "Staff Member"}</span>
                {renderStaffStatusPill({ current_status: tokenData.staff_status, delay_minutes: tokenData.delay_minutes, status_note: tokenData.status_note })}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center">
          <Button
            type="button"
            variant="outline"
            onClick={handleToggleNotification}
            className={`py-1 px-3 text-xs font-medium transition-all ${
              notifOpted
                ? "bg-sage-50 border-sage-300 text-sage-800"
                : "bg-dusk-50 border-dusk-200 text-dusk-600"
            }`}
          >
            {notifOpted ? "🔔 Notifications ON" : "🔕 Notifications OFF"}
          </Button>
          {notifMsg && <span className="text-sage-600 font-semibold text-[11px]">{notifMsg}</span>}
        </div>
      </div>
    </Card>
  );
}

export default function CustomerHomePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Change Password Modal State
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  const handlePasswordUpdatedLogout = () => {
    alert("Password updated successfully! For security, you have been logged out from all devices. Please sign in with your new password.");
    logout();
    navigate("/login", { replace: true });
  };

  // Booking Modal State
  const [bookingOpen, setBookingOpen] = useState(false);
  const [businesses, setBusinesses] = useState([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState("");
  const [businessDetails, setBusinessDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const [bookingForm, setBookingForm] = useState({
    service_id: "",
    staff_id: "",
    start_time: "",
    notes: "",
  });
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Cancel Modal State
  const [cancellingApptId, setCancellingApptId] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  // Available Slots State
  const todayStr = new Date().toISOString().split("T")[0];
  const [bookingDate, setBookingDate] = useState(todayStr);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Search states for Home Page & Booking Modal
  const [businessSearch, setBusinessSearch] = useState("");
  const [modalBizSearch, setModalBizSearch] = useState("");
  const [modalServiceSearch, setModalServiceSearch] = useState("");
  const [modalStaffSearch, setModalStaffSearch] = useState("");

  const filteredBusinesses = businesses.filter((b) => {
    const q = businessSearch.toLowerCase().trim();
    if (!q) return true;
    const nameMatch = b.name?.toLowerCase().includes(q);
    const typeMatch = b.business_type?.toLowerCase().includes(q);
    const addressMatch = b.address?.toLowerCase().includes(q);
    const serviceMatch = b.services?.some((s) => s.name?.toLowerCase().includes(q));
    return nameMatch || typeMatch || addressMatch || serviceMatch;
  });

  const filteredModalBusinesses = businesses.filter((b) => {
    const q = modalBizSearch.toLowerCase().trim();
    if (!q) return true;
    return b.name?.toLowerCase().includes(q) || b.business_type?.toLowerCase().includes(q);
  });

  const filteredModalServices = (businessDetails?.services || []).filter((s) => {
    const q = modalServiceSearch.toLowerCase().trim();
    if (!q) return true;
    return s.name?.toLowerCase().includes(q) || s.price?.toString().includes(q);
  });

  const filteredModalStaff = (businessDetails?.staff || []).filter((st) => {
    const q = modalStaffSearch.toLowerCase().trim();
    if (!q) return true;
    const name = st.user?.full_name || "";
    const pos = st.position || "";
    return name.toLowerCase().includes(q) || pos.toLowerCase().includes(q);
  });

  // Onboarding Tour State
  const [customerTourOpen, setCustomerTourOpen] = useState(false);

  useEffect(() => {
    if (user?.id) {
      const tourKey = `bookflow_customer_spotlight_seen_${user.id}`;
      const tourSeen = localStorage.getItem(tourKey);
      if (!tourSeen) {
        setCustomerTourOpen(true);
      }
    }
  }, [user]);

  const handleCloseCustomerTour = () => {
    if (user?.id) {
      localStorage.setItem(`bookflow_customer_spotlight_seen_${user.id}`, "true");
    }
    setCustomerTourOpen(false);
  };

  const fetchSlots = async (businessId, serviceId, staffId, date) => {
    if (!businessId || !serviceId || !date) return;
    setLoadingSlots(true);
    try {
      const { data } = await customerPortalApi.getAvailableSlots(businessId, {
        service_id: serviceId,
        staff_id: staffId || undefined,
        date: date,
      });
      setAvailableSlots(data);
    } catch {
      setAvailableSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    if (bookingOpen && selectedBusinessId && bookingForm.service_id && bookingDate) {
      fetchSlots(selectedBusinessId, bookingForm.service_id, bookingForm.staff_id, bookingDate);
    }
  }, [bookingOpen, selectedBusinessId, bookingForm.service_id, bookingForm.staff_id, bookingDate]);

  const loadAppointments = async () => {
    try {
      const apptsRes = await customerPortalApi.getMyAppointments();
      setAppointments(apptsRes.data);
    } catch {
      // Ignore background refresh errors
    }
  };

  const loadInitialData = async () => {
    setLoading(true);
    try {
      const [apptsRes, bizRes] = await Promise.all([
        customerPortalApi.getMyAppointments(),
        customerPortalApi.listBusinesses(),
      ]);
      setAppointments(apptsRes.data);
      setBusinesses(bizRes.data);
    } catch {
      setError("Unable to load your customer portal data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  const openBookingModalWithBusiness = (targetBusinessId = null) => {
    const bizId = targetBusinessId || (businesses.length > 0 ? businesses[0].id : "");
    setBookingOpen(true);
    setBookingError("");
    setSuccessMsg("");
    if (bizId) {
      setSelectedBusinessId(bizId);
      fetchBusinessDetails(bizId);
    }
  };

  const openBookingModal = () => openBookingModalWithBusiness(null);

  const fetchBusinessDetails = async (businessId) => {
    if (!businessId) return;
    setLoadingDetails(true);
    try {
      const { data } = await customerPortalApi.getBusinessDetails(businessId);
      setBusinessDetails(data);
      if (data.services && data.services.length > 0) {
        setBookingForm((prev) => ({ ...prev, service_id: data.services[0].id }));
      } else {
        setBookingForm((prev) => ({ ...prev, service_id: "" }));
      }
    } catch {
      setBookingError("Unable to load services for this business.");
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleBusinessChange = (e) => {
    const id = e.target.value;
    setSelectedBusinessId(id);
    setBookingForm({ service_id: "", staff_id: "", start_time: "", notes: "" });
    fetchBusinessDetails(id);
  };

  const [toast, setToast] = useState(null);

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    if (!selectedBusinessId || !bookingForm.service_id || !bookingForm.start_time) {
      setBookingError("Please select a business, service, and valid date/time.");
      return;
    }
    setSubmittingBooking(true);
    setBookingError("");
    try {
      const payload = {
        business_id: selectedBusinessId,
        service_id: bookingForm.service_id,
        staff_id: bookingForm.staff_id || null,
        start_time: bookingForm.start_time,
        notes: bookingForm.notes || null,
      };
      await customerPortalApi.bookAppointment(payload);
      soundFx.playSuccess();
      setToast({ type: "success", title: "Appointment Booked!", message: "Your appointment has been successfully scheduled." });
      setSuccessMsg("Appointment booked successfully!");
      setBookingOpen(false);
      setBookingForm({ service_id: "", staff_id: "", start_time: "", notes: "" });
      await loadAppointments();
    } catch (err) {
      soundFx.playAlert();
      setBookingError(err.response?.data?.detail || "Failed to book appointment. Check time slot availability.");
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleCancelAppointment = async () => {
    if (!cancellingApptId) return;
    setCancelling(true);
    try {
      await customerPortalApi.cancelAppointment(cancellingApptId, cancelReason);
      soundFx.playAlert();
      setToast({ type: "alert", title: "Appointment Cancelled", message: "Your appointment has been cancelled." });
      setCancellingApptId(null);
      setCancelReason("");
      setSuccessMsg("Appointment cancelled successfully.");
      await loadAppointments();
    } catch (err) {
      soundFx.playAlert();
      alert(err.response?.data?.detail || "Failed to cancel appointment.");
    } finally {
      setCancelling(false);
    }
  };

  const safeAppointments = Array.isArray(appointments) ? appointments : [];
  const upcomingAppointments = safeAppointments.filter((a) => a.status === "pending" || a.status === "confirmed");
  const pastAppointments = safeAppointments.filter((a) => a.status === "completed" || a.status === "cancelled" || a.status === "no_show");
  const activeLiveAppointments = upcomingAppointments;

  return (
    <div className="min-h-screen bg-paper pb-16">
      {/* Sticky Header Bar */}
      <header className="border-b border-dusk-100 bg-white shadow-sm sticky top-0 z-10" data-tour="customer-header">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-dusk-500 font-display font-bold text-white">
              B
            </div>
            <div>
              <span className="font-display text-lg font-semibold text-ink">BookFlow</span>
              <span className="ml-2 text-xs font-medium text-dusk-400">Customer Portal</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <div className="text-right hidden sm:block">
              <div className="text-sm font-medium text-ink">{user?.full_name || "Customer"}</div>
              <div className="text-xs text-dusk-400">{user?.email || ""}</div>
            </div>

            <Button
              variant="outline"
              onClick={() => setCustomerTourOpen(true)}
              className="py-1.5 px-2.5 text-xs flex items-center gap-1 border-dusk-200 text-dusk-700 hover:bg-dusk-50"
              title="Replay Customer Portal Guided Tour"
            >
              ❓ <span className="hidden sm:inline">Guided Tour</span>
            </Button>

            <Button
              variant="outline"
              onClick={() => setChangePasswordOpen(true)}
              className="py-1.5 px-2.5 text-xs flex items-center gap-1 border-dusk-200 text-dusk-700 hover:bg-dusk-50"
            >
              🔒 <span className="hidden sm:inline">Update Password</span>
            </Button>
            <Button variant="outline" onClick={logout} className="py-1.5 px-2.5 text-xs text-clay-600 border-clay-200 hover:bg-clay-50 font-medium">
              <span className="hidden sm:inline">Sign out</span>
              <span className="sm:hidden">Exit</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-5xl px-3 sm:px-6 pt-6 sm:pt-8 pb-12">
        {/* Welcome & Primary CTA */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-8" data-tour="customer-book-cta">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
              Welcome, {user?.full_name ? user.full_name.split(" ")[0] : "Customer"}!
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-dusk-500">
              Manage your upcoming bookings or schedule a new appointment with local businesses.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-center">
            <Button variant="primary" onClick={openBookingModal} className="shadow-md py-2 px-3 text-xs sm:text-sm">
              + <span className="hidden sm:inline">Book Appointment</span><span className="sm:hidden">Book Appt</span>
            </Button>
          </div>
        </div>

        {/* Success Alert */}
        {successMsg && (
          <div className="mb-6 rounded-lg bg-sage-50 border border-sage-200 p-4 text-sm text-sage-700 flex items-center justify-between">
            <span>{successMsg}</span>
            <button onClick={() => setSuccessMsg("")} className="text-sage-500 hover:text-sage-700 font-bold">
              ×
            </button>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-8" data-tour="customer-stats">
          <StatCard label="Total Bookings" value={appointments.length} />
          <StatCard label="Upcoming" value={upcomingAppointments.length} tone="text-ember-600" />
          <StatCard label="Completed" value={appointments.filter((a) => a.status === "completed").length} tone="text-sage-600" />
          <StatCard label="Cancelled" value={appointments.filter((a) => a.status === "cancelled").length} tone="text-clay-600" />
        </div>

        {/* Content Section */}
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Spinner />
          </div>
        ) : error ? (
          <p className="text-sm text-clay-500">{error}</p>
        ) : (
          <div className="flex flex-col gap-8">
            {/* Live Token & Queue Tracking Cards */}
            <div data-tour="customer-live-token" className="flex flex-col gap-4">
              {activeLiveAppointments.map((appt) => (
                <CustomerLiveTokenTrackCard
                  key={appt.id}
                  appointment={appt}
                  customerId={user?.id}
                  setToast={setToast}
                  onRefreshAppointments={loadAppointments}
                />
              ))}
            </div>

            {/* Upcoming Appointments */}
            <Card className="p-6" data-tour="customer-upcoming">
              <h2 className="font-display text-lg font-semibold text-ink mb-4">Upcoming Appointments</h2>
              {upcomingAppointments.length === 0 ? (
                <EmptyState
                  title="No upcoming appointments"
                  description="You don't have any scheduled appointments right now."
                  action={
                    <Button variant="outline" onClick={openBookingModal}>
                      Book your first appointment
                    </Button>
                  }
                />
              ) : (
                <div className="flex flex-col gap-4">
                  {upcomingAppointments.map((appt) => {
                    const startDate = new Date(appt.start_time);
                    const formattedDate = startDate.toLocaleDateString([], {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    });
                    const formattedTime = startDate.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

                    return (
                      <div
                        key={appt.id}
                        className="flex flex-col gap-3 rounded-lg border border-dusk-100 p-4 sm:flex-row sm:items-center sm:justify-between bg-white hover:border-dusk-200 transition-all"
                      >
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2">
                            <span className="font-display font-semibold text-ink text-base">
                              {appt.business_name}
                            </span>
                            <StatusBadge status={appt.status} />
                          </div>
                          <div className="text-sm text-dusk-600">
                            <span className="font-medium text-ink-soft">{appt.service_name}</span>
                            {appt.staff_name && <span className="text-dusk-400"> · with {appt.staff_name}</span>}
                          </div>
                          <div className="text-xs text-dusk-400 mt-0.5">
                            📅 {formattedDate} at 🕒 {formattedTime}
                          </div>
                          {appt.notes && (
                            <div className="mt-1 text-xs text-dusk-500 bg-dusk-50/50 p-2 rounded border border-dusk-100/50">
                              Note: {appt.notes}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 self-start sm:self-center">
                          <Button
                            variant="danger"
                            className="text-xs py-1.5 px-3"
                            onClick={() => setCancellingApptId(appt.id)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            {/* Past / History Appointments */}
            {pastAppointments.length > 0 && (
              <Card className="p-6">
                <div className="flex items-center justify-between mb-4 pb-2 border-b border-dusk-100">
                  <h2 className="font-display text-lg font-semibold text-ink">Past & Cancelled Appointments</h2>
                  <span className="text-xs font-semibold text-dusk-600 bg-dusk-50 px-2.5 py-1 rounded-full border border-dusk-200">
                    {pastAppointments.length} Records
                  </span>
                </div>
                <div className="max-h-80 overflow-y-auto pr-2 flex flex-col gap-3 scrollbar-thin scrollbar-thumb-dusk-300">
                  {pastAppointments.map((appt) => {
                    const startDate = new Date(appt.start_time);
                    const formattedDate = startDate.toLocaleDateString([], {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    });
                    const formattedTime = startDate.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
                    const isSkipped = appt.queue_status === "skipped" || (appt.cancellation_reason && appt.cancellation_reason.toLowerCase().includes("skipped"));

                    return (
                      <div
                        key={appt.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-dusk-100 py-3.5 last:border-0 gap-3"
                      >
                        <div className="flex-1">
                          <div className="text-sm font-bold text-ink flex items-center gap-2">
                            <span>{appt.service_name || "Service"}</span>
                            {isSkipped && (
                              <span className="text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-300 px-2 py-0.5 rounded-md">
                                ⚠️ Skipped
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-dusk-500 font-medium mt-0.5">
                            {appt.business_name} {appt.staff_name ? `· ${appt.staff_name}` : ""}
                          </div>
                          <div className="text-xs text-dusk-400 mt-0.5">
                            📅 {formattedDate} at {formattedTime}
                          </div>
                          {appt.cancellation_reason && (
                            <div className="text-xs text-amber-900 bg-amber-50 p-2.5 rounded-lg border border-amber-200 mt-2 font-medium">
                              ⚠️ {appt.cancellation_reason}
                            </div>
                          )}
                        </div>
                        <div className="self-start sm:self-center shrink-0">
                          <StatusBadge status={isSkipped ? "skipped" : appt.status} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            )}

            {/* Separate Available Businesses Section */}
            <div className="mt-8 border-t border-dusk-100 pt-8" data-tour="customer-businesses">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-ink">Available Businesses</h2>
                  <p className="text-xs text-dusk-500">
                    Browse all registered businesses, view location, contact details, operating hours, and active services.
                  </p>
                </div>
                <Badge tone="info">{filteredBusinesses.length} Businesses Found</Badge>
              </div>

              {/* Business Search Bar */}
              <div className="mb-6">
                <div className="relative">
                  <Input
                    type="text"
                    placeholder="🔍 Search businesses by name, type (clinic, salon, gym), location, or service..."
                    value={businessSearch}
                    onChange={(e) => setBusinessSearch(e.target.value)}
                    className="py-2.5 text-sm bg-white shadow-sm border-dusk-200 focus:border-dusk-500 rounded-xl"
                  />
                  {businessSearch && (
                    <button
                      onClick={() => setBusinessSearch("")}
                      className="absolute right-3 top-2.5 text-dusk-400 hover:text-ink text-sm font-bold"
                    >
                      ✕ Clear
                    </button>
                  )}
                </div>
              </div>

              {filteredBusinesses.length === 0 ? (
                <Card className="p-8 text-center text-dusk-400">
                  {businessSearch ? `No businesses found matching "${businessSearch}".` : "No businesses available at the moment."}
                </Card>
              ) : (
                <div className="grid gap-6 md:grid-cols-2">
                  {filteredBusinesses.map((biz) => (
                    <Card
                      key={biz.id}
                      className="flex flex-col justify-between p-6 transition-all hover:shadow-lg border border-dusk-100/80 bg-white"
                    >
                      <div>
                        {/* Title & Type Badge */}
                        <div className="flex items-start justify-between gap-3 border-b border-dusk-100 pb-3.5 mb-4">
                          <div>
                            <h3 className="font-display text-lg font-bold text-ink">{biz.name}</h3>
                            {biz.tagline && <p className="text-xs text-dusk-500 italic mt-0.5">{biz.tagline}</p>}
                          </div>
                          <Badge tone="sage">{biz.business_type}</Badge>
                        </div>

                        {/* Contact Info & Location */}
                        <div className="flex flex-col gap-2 text-xs text-dusk-600 mb-4 bg-dusk-50/60 p-3 rounded-lg border border-dusk-100/50">
                          {biz.address && (
                            <div className="flex items-start gap-2">
                              <span className="text-sm">📍</span>
                              <span className="font-medium text-ink-soft">{biz.address}</span>
                            </div>
                          )}
                          <div className="flex flex-wrap items-center gap-4 pt-1 border-t border-dusk-100/60">
                            {biz.phone && (
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs">📞</span>
                                <span>{biz.phone}</span>
                              </div>
                            )}
                            {biz.email && (
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs">✉️</span>
                                <span>{biz.email}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Operating Hours / Timings */}
                        <div className="mb-4">
                          <div className="text-xs font-semibold text-ink-soft mb-1.5 flex items-center gap-1.5">
                            <span>🕒</span> Operating Hours / Timings
                          </div>
                          <WorkingHoursBadge hours={biz.working_hours} />
                        </div>

                        {/* Available Services */}
                        <div className="mb-4">
                          <div className="text-xs font-semibold text-ink-soft mb-1.5 flex items-center gap-1.5">
                            <span>✂️</span> Services Offered ({biz.services?.length || 0})
                          </div>
                          {!biz.services || biz.services.length === 0 ? (
                            <p className="text-xs text-dusk-400 italic">No services listed yet.</p>
                          ) : (
                            <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
                              {biz.services.map((s) => (
                                <span
                                  key={s.id}
                                  className="inline-flex items-center gap-1 rounded-md bg-sage-50 text-sage-800 border border-sage-200/80 px-2.5 py-1 text-[11px] font-medium"
                                >
                                  <span>{s.name}</span>
                                  <span className="text-sage-600 font-bold">
                                    · ₹{parseFloat(s.price).toFixed(0)} ({s.duration_minutes}m)
                                  </span>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Direct Booking Button */}
                      <div className="pt-3 border-t border-dusk-100 mt-2">
                        <Button
                          className="w-full justify-center shadow-sm py-2.5"
                          onClick={() => openBookingModalWithBusiness(biz.id)}
                        >
                          Book Appointment at {biz.name.split(" ")[0]}
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Booking Modal */}
      {bookingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-xl border border-dusk-100 bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto flex flex-col">
            <div className="flex items-center justify-between border-b border-dusk-100 pb-3 mb-4">
              <h2 className="font-display text-xl font-semibold text-ink">Book New Appointment</h2>
              <button onClick={() => setBookingOpen(false)} className="text-dusk-400 hover:text-ink text-xl font-bold">
                ×
              </button>
            </div>

            <form onSubmit={handleBookSubmit} className="flex flex-col gap-4">
              {/* Business Select with Search */}
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs font-semibold text-ink">
                  <span>1. Select Business</span>
                  <span className="text-[11px] text-dusk-400 font-normal">
                    {filteredModalBusinesses.length} of {businesses.length} available
                  </span>
                </div>
                <Input
                  type="text"
                  placeholder="🔍 Filter business by name or type..."
                  value={modalBizSearch}
                  onChange={(e) => setModalBizSearch(e.target.value)}
                  className="py-1.5 text-xs border-dusk-200"
                />
                <Select
                  value={selectedBusinessId}
                  onChange={handleBusinessChange}
                  required
                >
                  {filteredModalBusinesses.length === 0 ? (
                    <option value="">No business matches filter</option>
                  ) : (
                    filteredModalBusinesses.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.business_type})
                      </option>
                    ))
                  )}
                </Select>
              </div>

              {loadingDetails ? (
                <div className="flex h-20 items-center justify-center">
                  <Spinner />
                </div>
              ) : (
                <>
                  {/* Service Select with Search */}
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-ink">
                      <span>2. Select Service</span>
                      <span className="text-[11px] text-dusk-400 font-normal">
                        {filteredModalServices.length} of {businessDetails?.services?.length || 0} services
                      </span>
                    </div>
                    <Input
                      type="text"
                      placeholder="🔍 Filter services by name or price..."
                      value={modalServiceSearch}
                      onChange={(e) => setModalServiceSearch(e.target.value)}
                      className="py-1.5 text-xs border-dusk-200"
                    />
                    <Select
                      value={bookingForm.service_id}
                      onChange={(e) => setBookingForm({ ...bookingForm, service_id: e.target.value })}
                      required
                    >
                      {filteredModalServices.length === 0 ? (
                        <option value="">No service matches filter</option>
                      ) : (
                        filteredModalServices.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.duration_minutes} min — ₹{parseFloat(s.price).toFixed(2)})
                          </option>
                        ))
                      )}
                    </Select>
                  </div>

                  {/* Staff Select with Search */}
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-ink">
                      <span>3. Select Staff (Optional)</span>
                    </div>
                    <Input
                      type="text"
                      placeholder="🔍 Filter staff by name or role..."
                      value={modalStaffSearch}
                      onChange={(e) => setModalStaffSearch(e.target.value)}
                      className="py-1.5 text-xs border-dusk-200"
                    />
                    <Select
                      value={bookingForm.staff_id}
                      onChange={(e) => setBookingForm({ ...bookingForm, staff_id: e.target.value })}
                    >
                      <option value="">Any Available Staff</option>
                      {filteredModalStaff.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.user?.full_name || "Staff"} {st.position ? `(${st.position})` : ""}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Input
                      label="4. Select Date"
                      type="date"
                      min={todayStr}
                      required
                      value={bookingDate}
                      onChange={(e) => {
                        setBookingDate(e.target.value);
                        setBookingForm((prev) => ({ ...prev, start_time: "" }));
                      }}
                    />

                    <div className="mt-1">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-medium text-ink-soft">Available Time Slots</span>
                        <span className="flex items-center gap-1.5 text-[11px] text-dusk-400">
                          <span className="inline-block h-2 w-2 rounded-full bg-sage-500" /> Green = Available
                          <span className="inline-block h-2 w-2 rounded-full bg-dusk-300 ml-1" /> Muted = Booked
                        </span>
                      </div>

                      {loadingSlots ? (
                        <div className="flex h-16 items-center justify-center">
                          <Spinner />
                        </div>
                      ) : availableSlots.length === 0 ? (
                        <p className="text-xs text-dusk-400 bg-dusk-50/70 p-3 rounded-lg text-center">
                          No slots available on this date or business is closed. Try selecting another date.
                        </p>
                      ) : (
                        <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto p-1">
                          {availableSlots.map((slot) => {
                            const isSelected = bookingForm.start_time === slot.start_time;
                            return (
                              <button
                                type="button"
                                key={slot.start_time}
                                disabled={!slot.available}
                                onClick={() => setBookingForm((prev) => ({ ...prev, start_time: slot.start_time }))}
                                className={`rounded-lg py-2 px-2 text-xs font-semibold transition-all border text-center ${
                                  isSelected
                                    ? "bg-sage-600 text-white border-sage-700 shadow-md ring-2 ring-sage-400 scale-105"
                                    : slot.available
                                    ? "bg-sage-50 text-sage-800 border-sage-300 hover:bg-sage-200 cursor-pointer shadow-sm"
                                    : "bg-dusk-50 text-dusk-400 border-dusk-200 opacity-40 cursor-not-allowed line-through"
                                }`}
                              >
                                {slot.display_time}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  <Textarea
                    label="Notes for Business (Optional)"
                    rows={2}
                    placeholder="Any special requests or instructions..."
                    value={bookingForm.notes}
                    onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
                  />
                </>
              )}

              {bookingError && <p className="text-sm text-clay-500">{bookingError}</p>}

              <div className="mt-2 flex items-center justify-end gap-3 border-t border-dusk-100 pt-4">
                <Button type="button" variant="outline" onClick={() => setBookingOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submittingBooking || loadingDetails || !selectedBusinessId}>
                  {submittingBooking ? "Booking..." : "Confirm Booking"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Dialog */}
      {cancellingApptId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-xl border border-dusk-100 bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-semibold text-ink mb-2">Cancel Appointment</h3>
            <p className="text-sm text-dusk-500 mb-4">
              Are you sure you want to cancel this appointment?
            </p>
            <Input
              label="Reason for cancellation (Optional)"
              placeholder="e.g., Schedule conflict"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="mb-4"
            />
            <div className="flex items-center justify-end gap-3">
              <Button variant="outline" onClick={() => setCancellingApptId(null)}>
                Keep Appointment
              </Button>
              <Button variant="danger" onClick={handleCancelAppointment} disabled={cancelling}>
                {cancelling ? "Cancelling..." : "Confirm Cancellation"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Customer Spotlight Tour Modal */}
      <CustomerOnboardingTourModal
        isOpen={customerTourOpen}
        onClose={handleCloseCustomerTour}
        userName={user?.full_name}
      />

      {/* Change Password Modal */}
      <ChangePasswordModal
        isOpen={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
        onSuccessLogout={handlePasswordUpdatedLogout}
      />

      <NotificationToast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
