import { Badge } from "./ui";

const STATUS_TONE = {
  pending: "warning",
  confirmed: "default",
  completed: "success",
  cancelled: "danger",
  no_show: "danger",
  skipped: "danger",
};

const STATUS_LABEL = {
  pending: "Pending",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No-show",
  skipped: "Skipped",
};

export function StatusBadge({ status }) {
  return <Badge tone={STATUS_TONE[status] || "default"}>{STATUS_LABEL[status] || status}</Badge>;
}

// Signature element: a vertical day-rhythm timeline that visualizes appointments
// as blocks against the hours of the day — the core mental model of the product.
export function DayTimeline({ appointments = [], startHour = 8, endHour = 20 }) {
  const hours = [];
  for (let h = startHour; h <= endHour; h++) hours.push(h);
  const totalMinutes = (endHour - startHour) * 60;

  function positionFor(dateStr) {
    const d = new Date(dateStr);
    const minutes = (d.getHours() - startHour) * 60 + d.getMinutes();
    return Math.max(0, Math.min(100, (minutes / totalMinutes) * 100));
  }

  function durationPercent(start, end) {
    const s = new Date(start);
    const e = new Date(end);
    const minutes = (e - s) / 60000;
    return Math.max(2, (minutes / totalMinutes) * 100);
  }

  return (
    <div className="relative flex gap-3">
      <div className="flex w-12 flex-col justify-between py-1 text-right text-[11px] text-dusk-400">
        {hours.map((h) => (
          <div key={h} style={{ height: `${100 / (hours.length - 1)}%` }}>
            {h % 12 === 0 ? 12 : h % 12}
            {h < 12 ? "am" : "pm"}
          </div>
        ))}
      </div>
      <div className="relative flex-1 rounded-lg border border-dusk-100 bg-dusk-50/40" style={{ minHeight: 320 }}>
        {hours.map((h, i) => (
          <div
            key={h}
            className="absolute left-0 right-0 border-t border-dusk-100"
            style={{ top: `${(i / (hours.length - 1)) * 100}%` }}
          />
        ))}
        {appointments.map((a) => (
          <div
            key={a.id}
            className={`absolute left-2 right-2 rounded-md border px-2 py-1 text-[11px] font-medium leading-tight shadow-sm ${
              a.status === "cancelled"
                ? "border-clay-500/30 bg-clay-500/10 text-clay-600 line-through"
                : a.status === "completed"
                ? "border-sage-500/30 bg-sage-500/10 text-sage-600"
                : "border-ember-400/40 bg-ember-50 text-ember-600"
            }`}
            style={{
              top: `${positionFor(a.start_time)}%`,
              height: `${durationPercent(a.start_time, a.end_time)}%`,
            }}
            title={`${a.customer_name || "Customer"} · ${a.service_name || ""}`}
          >
            <div className="truncate">{a.customer_name || "Customer"}</div>
            <div className="truncate opacity-70">{a.service_name}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
