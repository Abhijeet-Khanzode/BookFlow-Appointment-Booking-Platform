import { useEffect, useState } from "react";
import { appointmentApi, customerApi, serviceApi, staffApi, queueApi } from "../api/resources";
import { Button, Card, Input, Select, Spinner, EmptyState } from "../components/ui";
import { StatusBadge, DayTimeline } from "../components/appointment-ui";
import { soundFx } from "../utils/audio";
import NotificationToast from "../components/NotificationToast";

function toLocalInputValue(date) {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function BookingForm({ customers, services, staff, onSubmit, onCancel, saving, error }) {
  const [form, setForm] = useState({
    customer_id: customers[0]?.id || "",
    service_id: services[0]?.id || "",
    staff_id: staff[0]?.id || "",
    start_time: toLocalInputValue(new Date(Date.now() + 60 * 60 * 1000)),
    notes: "",
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ ...form, staff_id: form.staff_id || null });
      }}
      className="flex flex-col gap-4"
    >
      <div className="grid grid-cols-2 gap-4">
        <Select
          label="Customer"
          required
          value={form.customer_id}
          onChange={(e) => setForm({ ...form, customer_id: e.target.value })}
        >
          <option value="" disabled>
            Select a customer
          </option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.full_name}
            </option>
          ))}
        </Select>
        <Select
          label="Service"
          required
          value={form.service_id}
          onChange={(e) => setForm({ ...form, service_id: e.target.value })}
        >
          <option value="" disabled>
            Select a service
          </option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.duration_minutes} min)
            </option>
          ))}
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Select label="Staff (optional)" value={form.staff_id} onChange={(e) => setForm({ ...form, staff_id: e.target.value })}>
          <option value="">Any / unassigned</option>
          {staff.map((s) => (
            <option key={s.id} value={s.id}>
              {s.user.full_name}
            </option>
          ))}
        </Select>
        <Input
          label="Start time"
          type="datetime-local"
          required
          value={form.start_time}
          onChange={(e) => setForm({ ...form, start_time: e.target.value })}
        />
      </div>
      <Input label="Notes (optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
      {error && <p className="text-sm text-clay-500">{error}</p>}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "Booking…" : "Book appointment"}
        </Button>
      </div>
    </form>
  );
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [services, setServices] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [bookError, setBookError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [view, setView] = useState("list"); // list | timeline

  function load() {
    setLoading(true);
    const params = statusFilter ? { status: statusFilter } : {};
    Promise.all([appointmentApi.list(params), customerApi.list(), serviceApi.list(), staffApi.list()])
      .then(([apptRes, custRes, svcRes, staffRes]) => {
        setAppointments(apptRes.data);
        setCustomers(custRes.data);
        setServices(svcRes.data.filter((s) => s.is_active));
        setStaff(staffRes.data.filter((s) => s.is_active));
      })
      .finally(() => setLoading(false));
  }

  useEffect(load, [statusFilter]);

  const [toast, setToast] = useState(null);

  async function handleBook(payload) {
    setSaving(true);
    setBookError("");
    try {
      await appointmentApi.create({
        ...payload,
        start_time: payload.start_time,
      });
      soundFx.playSuccess();
      setToast({ type: "success", title: "Appointment Created", message: "New appointment booked successfully!" });
      setShowForm(false);
      load();
    } catch (err) {
      soundFx.playAlert();
      setBookError(err.response?.data?.detail || "Unable to book this appointment.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCancel(id) {
    const reason = prompt("Cancellation reason (optional):") || undefined;
    await appointmentApi.cancel(id, { cancellation_reason: reason });
    soundFx.playAlert();
    setToast({ type: "alert", title: "Appointment Cancelled", message: "Appointment cancelled." });
    load();
  }

  async function handleStatus(id, status) {
    await appointmentApi.updateStatus(id, { status });
    soundFx.playChime();
    setToast({ type: "chime", title: "Status Updated", message: `Appointment status updated to ${status}.` });
    load();
  }

  async function handleCheckIn(id) {
    try {
      const { data } = await queueApi.checkIn(id);
      soundFx.playChime();
      setToast({ type: "chime", title: "Token Assigned", message: `Check-in successful! Token #${data.token_number} assigned for today.` });
      setAppointments((prev) =>
        prev.map((item) => (item.id === id ? { ...item, token_number: data.token_number, queue_status: data.queue_status } : item))
      );
      load();
    } catch (err) {
      soundFx.playAlert();
      alert(err.response?.data?.detail || "Check-in failed.");
    }
  }

  const todayAppointments = appointments.filter((a) => {
    const d = new Date(a.start_time);
    const now = new Date();
    return d.toDateString() === now.toDateString();
  });

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Appointments</h1>
          <p className="text-sm text-dusk-500">Book, reschedule, and track every appointment.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-dusk-200 p-0.5">
            <button
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${view === "list" ? "bg-dusk-500 text-white" : "text-dusk-500"}`}
              onClick={() => setView("list")}
            >
              List
            </button>
            <button
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${view === "timeline" ? "bg-dusk-500 text-white" : "text-dusk-500"}`}
              onClick={() => setView("timeline")}
            >
              Today's timeline
            </button>
          </div>
          <Button onClick={() => setShowForm(true)}>Book appointment</Button>
        </div>
      </div>

      {showForm && (
        <Card className="p-5">
          <h2 className="mb-4 font-display text-base font-semibold text-ink">New appointment</h2>
          {customers.length === 0 || services.length === 0 ? (
            <p className="text-sm text-dusk-500">
              You need at least one customer and one active service before booking an appointment.
            </p>
          ) : (
            <BookingForm
              customers={customers}
              services={services}
              staff={staff}
              onSubmit={handleBook}
              onCancel={() => setShowForm(false)}
              saving={saving}
              error={bookError}
            />
          )}
        </Card>
      )}

      {view === "timeline" ? (
        <Card className="p-5">
          <h2 className="mb-4 font-display text-base font-semibold text-ink">
            Today · {new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}
          </h2>
          {todayAppointments.length === 0 ? (
            <p className="text-sm text-dusk-400">Nothing on the books for today.</p>
          ) : (
            <div className="max-h-[550px] overflow-y-auto pr-1.5">
              <DayTimeline appointments={todayAppointments} />
            </div>
          )}
        </Card>
      ) : (
        <>
          <div className="flex gap-2">
            {["", "pending", "confirmed", "completed", "cancelled"].map((s) => (
              <button
                key={s || "all"}
                onClick={() => setStatusFilter(s)}
                className={`rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors ${
                  statusFilter === s ? "border-dusk-500 bg-dusk-500 text-white" : "border-dusk-200 text-dusk-600 hover:bg-dusk-50"
                }`}
              >
                {s || "All"}
              </button>
            ))}
          </div>

          {appointments.length === 0 ? (
            <Card>
              <EmptyState
                title="No appointments"
                description="Book your first appointment to get started."
                action={<Button onClick={() => setShowForm(true)}>Book appointment</Button>}
              />
            </Card>
          ) : (
            <div>
              {/* Desktop Table View */}
              <Card className="hidden md:block overflow-hidden p-0">
                <div className="max-h-[550px] overflow-y-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-dusk-50 text-xs uppercase tracking-wide text-dusk-500 sticky top-0 z-10 shadow-sm">
                      <tr>
                        <th className="px-5 py-3">When</th>
                        <th className="px-5 py-3">Customer</th>
                        <th className="px-5 py-3">Service</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dusk-50 font-medium">
                      {appointments.map((a) => (
                        <tr key={a.id} className="hover:bg-dusk-50/50 transition-colors">
                          <td className="px-5 py-3 text-ink-soft">
                            {new Date(a.start_time).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
                          </td>
                          <td className="px-5 py-3 font-semibold text-ink">{a.customer_name || "—"}</td>
                          <td className="px-5 py-3 text-dusk-600">{a.service_name || "—"}</td>
                          <td className="px-5 py-3">
                            <StatusBadge status={a.status} />
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex justify-end gap-2">
                              {!a.token_number && ["pending", "confirmed"].includes(a.status) && (
                                <Button variant="primary" onClick={() => handleCheckIn(a.id)} className="py-1 px-2.5 text-xs">
                                  🎟️ Check-in Token
                                </Button>
                              )}
                              {a.token_number && (
                                <span className="inline-flex items-center gap-1 font-display font-bold text-xs bg-sage-50 text-sage-700 px-2 py-1 rounded-md border border-sage-200">
                                  Token #{a.token_number}
                                </span>
                              )}
                              {a.status === "pending" && (
                                <Button variant="outline" onClick={() => handleStatus(a.id, "confirmed")}>
                                  Confirm
                                </Button>
                              )}
                              {["pending", "confirmed"].includes(a.status) && (
                                <Button variant="danger" onClick={() => handleCancel(a.id)}>
                                  Cancel
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>

              {/* Mobile Touch Card View */}
              <div className="flex flex-col gap-3 md:hidden max-h-[550px] overflow-y-auto pr-0.5">
                {appointments.map((a) => (
                  <Card key={a.id} className="p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-dusk-600 bg-dusk-50 px-2.5 py-1 rounded-md border border-dusk-100">
                        🕒 {new Date(a.start_time).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                      </span>
                      <StatusBadge status={a.status} />
                    </div>
                    <div>
                      <div className="font-bold text-ink text-base mb-0.5">{a.customer_name || "—"}</div>
                      <div className="text-xs text-dusk-500 font-medium">{a.service_name || "—"}</div>
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t border-dusk-100 justify-end">
                      {!a.token_number && ["pending", "confirmed"].includes(a.status) && (
                        <Button variant="primary" onClick={() => handleCheckIn(a.id)} className="flex-1 py-1.5 px-2.5 text-xs">
                          🎟️ Check-in Token
                        </Button>
                      )}
                      {a.token_number && (
                        <span className="inline-flex items-center gap-1 font-display font-bold text-xs bg-sage-50 text-sage-700 px-2 py-1 rounded-md border border-sage-200">
                          Token #{a.token_number}
                        </span>
                      )}
                      {a.status === "pending" && (
                        <Button variant="outline" onClick={() => handleStatus(a.id, "confirmed")} className="py-1.5 text-xs">
                          Confirm
                        </Button>
                      )}
                      {["pending", "confirmed"].includes(a.status) && (
                        <Button variant="danger" onClick={() => handleCancel(a.id)} className="py-1.5 text-xs">
                          Cancel
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <NotificationToast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
