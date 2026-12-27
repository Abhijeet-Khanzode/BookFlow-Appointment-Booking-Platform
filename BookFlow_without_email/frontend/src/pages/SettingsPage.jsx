import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { businessApi } from "../api/resources";
import { Button, Card, Input, Select } from "../components/ui";
import { useBusiness } from "../context/BusinessContext";

const DAYS = [
  ["monday", "Monday"],
  ["tuesday", "Tuesday"],
  ["wednesday", "Wednesday"],
  ["thursday", "Thursday"],
  ["friday", "Friday"],
  ["saturday", "Saturday"],
  ["sunday", "Sunday"],
];

const BUSINESS_TYPES = [
  ["clinic", "Clinic"],
  ["doctor", "Doctor"],
  ["salon", "Salon"],
  ["gym", "Gym"],
  ["coaching", "Coaching"],
  ["lawyer", "Lawyer"],
  ["consultant", "Consultant"],
  ["photographer", "Photographer"],
  ["freelancer", "Freelancer"],
  ["pet_clinic", "Pet Clinic"],
  ["other", "Other"],
];

export default function SettingsPage() {
  const context = useOutletContext();
  const { business, refreshBusiness } = useBusiness();
  const [form, setForm] = useState({
    name: business?.name || "",
    tagline: business?.tagline || "",
    business_type: business?.business_type || "other",
    address: business?.address || "",
    phone: business?.phone || "",
    email: business?.email || "",
    timezone: business?.timezone || "UTC",
    default_appointment_duration: business?.default_appointment_duration || 30,
    booking_buffer_minutes: business?.booking_buffer_minutes || 0,
  });
  const [hours, setHours] = useState(business?.working_hours || {});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function updateHour(day, field, value) {
    setHours((h) => ({ ...h, [day]: { ...h[day], [field]: value } }));
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await businessApi.update(form);
      await refreshBusiness();
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveHours() {
    setSaving(true);
    setSaved(false);
    try {
      await businessApi.update({ working_hours: hours });
      await refreshBusiness();
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  if (!business) return null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Settings</h1>
        <p className="text-sm text-dusk-500">Business profile, hours, and booking rules.</p>
      </div>

      <Card className="p-5">
        <h2 className="mb-4 font-display text-base font-semibold text-ink">Business profile</h2>
        <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Business name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Select label="Business type" value={form.business_type} onChange={(e) => setForm({ ...form, business_type: e.target.value })}>
              {BUSINESS_TYPES.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
          </div>
          <Input label="Tagline" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <div className="grid grid-cols-3 gap-4">
            <Input label="Timezone" value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} />
            <Input
              label="Default duration (min)"
              type="number"
              min={5}
              max={480}
              value={form.default_appointment_duration}
              onChange={(e) => setForm({ ...form, default_appointment_duration: Number(e.target.value) })}
            />
            <Input
              label="Booking buffer (min)"
              type="number"
              min={0}
              max={240}
              value={form.booking_buffer_minutes}
              onChange={(e) => setForm({ ...form, booking_buffer_minutes: Number(e.target.value) })}
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save profile"}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="p-5">
        <h2 className="mb-4 font-display text-base font-semibold text-ink">Working hours</h2>
        <div className="flex flex-col gap-3">
          {DAYS.map(([key, label]) => {
            const day = hours[key] || { open: "09:00", close: "18:00", closed: false };
            return (
              <div key={key} className="grid grid-cols-4 items-center gap-3">
                <span className="text-sm font-medium text-ink-soft">{label}</span>
                <Input
                  type="time"
                  value={day.open}
                  disabled={day.closed}
                  onChange={(e) => updateHour(key, "open", e.target.value)}
                />
                <Input
                  type="time"
                  value={day.close}
                  disabled={day.closed}
                  onChange={(e) => updateHour(key, "close", e.target.value)}
                />
                <label className="flex items-center gap-2 text-sm text-dusk-500">
                  <input
                    type="checkbox"
                    checked={day.closed}
                    onChange={(e) => updateHour(key, "closed", e.target.checked)}
                    className="h-4 w-4 rounded border-dusk-300 text-dusk-500"
                  />
                  Closed
                </label>
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex justify-end">
          <Button onClick={handleSaveHours} disabled={saving}>
            {saving ? "Saving…" : "Save hours"}
          </Button>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="mb-1 font-display text-base font-semibold text-ink">Account Security</h2>
        <p className="text-xs text-dusk-500 mb-4">
          Update your account login password. Updating your password will sign you out from all devices for security.
        </p>
        <div>
          <Button
            type="button"
            variant="outline"
            onClick={() => (context?.openChangePassword ? context.openChangePassword() : null)}
          >
            🔒 Change Password
          </Button>
        </div>
      </Card>

      {saved && <p className="text-sm text-sage-600">Changes saved.</p>}
    </div>
  );
}
