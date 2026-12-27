import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { dashboardApi } from "../api/resources";
import { Card, Spinner, Button } from "../components/ui";
import { StatusBadge } from "../components/appointment-ui";
import { useAuth } from "../context/AuthContext";

function StatCard({ label, value, tone = "text-ink", icon, bgTone = "bg-dusk-50" }) {
  return (
    <Card className="p-4 flex flex-col justify-between hover:shadow-md transition-all">
      <div className="flex items-center justify-between">
        <div className="text-xs font-medium uppercase tracking-wider text-dusk-400">{label}</div>
        {icon && <div className={`p-2 rounded-lg ${bgTone}`}>{icon}</div>}
      </div>
      <div className={`mt-2 font-display text-2xl font-bold ${tone}`}>{value}</div>
    </Card>
  );
}

function AppointmentRow({ appt }) {
  const time = new Date(appt.start_time).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return (
    <div className="flex items-center justify-between border-b border-dusk-50 py-3 last:border-0">
      <div>
        <div className="text-sm font-medium text-ink">{appt.customer_name || "Customer"}</div>
        <div className="text-xs text-dusk-500">
          {appt.service_name} {appt.staff_name ? `· ${appt.staff_name}` : ""}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs text-dusk-400">{time}</span>
        <StatusBadge status={appt.status} />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    dashboardApi
      .get()
      .then(({ data }) => setData(data))
      .catch(() => setError("Unable to load dashboard data."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (error) {
    return <p className="text-sm text-clay-500">{error}</p>;
  }

  const { stats, today_appointments, upcoming_appointments, recent_customers } = data;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">
            Welcome back, {user?.full_name?.split(" ")[0]}
          </h1>
          <p className="text-sm text-dusk-500">Here's what's happening across your business today.</p>
        </div>
        <Link to="/app/appointments">
          <Button>Book appointment</Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <StatCard
          label="Today"
          value={stats.today_count}
          bgTone="bg-blue-50 text-blue-600"
          icon={<svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>}
        />
        <StatCard
          label="Upcoming"
          value={stats.upcoming_count}
          tone="text-ember-600"
          bgTone="bg-amber-50 text-amber-600"
          icon={<svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>}
        />
        <StatCard
          label="Completed"
          value={stats.completed_count}
          tone="text-sage-600"
          bgTone="bg-sage-50 text-sage-600"
          icon={<svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>}
        />
        <StatCard
          label="Cancelled"
          value={stats.cancelled_count}
          tone="text-clay-600"
          bgTone="bg-clay-50 text-clay-600"
          icon={<svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>}
        />
        <StatCard
          label="Customers"
          value={stats.total_customers}
          bgTone="bg-purple-50 text-purple-600"
          icon={<svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/></svg>}
        />
        <StatCard
          label="Revenue"
          value={`₹${stats.total_revenue_completed.toFixed(2)}`}
          tone="text-emerald-700"
          bgTone="bg-emerald-50 text-emerald-600"
          icon={<svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-display text-base font-semibold text-ink">Today's appointments</h2>
            <span className="text-xs font-semibold text-dusk-400 bg-dusk-50 px-2 py-0.5 rounded-md border border-dusk-100">
              {today_appointments.length} Total
            </span>
          </div>
          {today_appointments.length === 0 ? (
            <p className="mt-4 text-sm text-dusk-400">No appointments scheduled for today.</p>
          ) : (
            <div className="mt-3 max-h-[320px] overflow-y-auto pr-1.5 divide-y divide-dusk-50">
              {today_appointments.map((a) => (
                <AppointmentRow key={a.id} appt={a} />
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-display text-base font-semibold text-ink">Upcoming appointments</h2>
            <span className="text-xs font-semibold text-dusk-400 bg-dusk-50 px-2 py-0.5 rounded-md border border-dusk-100">
              {upcoming_appointments.length} Total
            </span>
          </div>
          {upcoming_appointments.length === 0 ? (
            <p className="mt-4 text-sm text-dusk-400">Nothing coming up yet.</p>
          ) : (
            <div className="mt-3 max-h-[320px] overflow-y-auto pr-1.5 divide-y divide-dusk-50">
              {upcoming_appointments.map((a) => (
                <AppointmentRow key={a.id} appt={a} />
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="font-display text-base font-semibold text-ink">Recent customers</h2>
        {recent_customers.length === 0 ? (
          <p className="mt-4 text-sm text-dusk-400">No customers yet.</p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recent_customers.map((c) => (
              <div key={c.id} className="rounded-lg border border-dusk-100 px-3 py-2.5">
                <div className="text-sm font-medium text-ink">{c.full_name}</div>
                <div className="text-xs text-dusk-500">{c.email || c.phone || "—"}</div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
