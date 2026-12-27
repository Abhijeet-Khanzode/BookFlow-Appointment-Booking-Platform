import { useEffect, useState } from "react";
import { staffApi, serviceApi } from "../api/resources";
import { Button, Card, Input, Spinner, EmptyState, Badge } from "../components/ui";

function StaffForm({ services, onSubmit, onCancel, saving, error }) {
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    phone: "",
    position: "",
    assigned_service_ids: [],
  });

  function toggleService(id) {
    setForm((f) => ({
      ...f,
      assigned_service_ids: f.assigned_service_ids.includes(id)
        ? f.assigned_service_ids.filter((s) => s !== id)
        : [...f.assigned_service_ids, id],
    }));
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(form);
      }}
      className="flex flex-col gap-4"
    >
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Full name"
          required
          value={form.full_name}
          onChange={(e) => setForm({ ...form, full_name: e.target.value })}
        />
        <Input
          label="Position"
          value={form.position}
          onChange={(e) => setForm({ ...form, position: e.target.value })}
          placeholder="Senior Stylist"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Email"
          type="email"
          required
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <Input
          label="Phone"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
        />
      </div>
      <Input
        label="Temporary password"
        type="password"
        required
        minLength={8}
        value={form.password}
        onChange={(e) => setForm({ ...form, password: e.target.value })}
        placeholder="At least 8 characters"
      />
      {services.length > 0 && (
        <div>
          <label className="text-sm font-medium text-ink-soft">Assigned services</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {services.map((s) => (
              <button
                type="button"
                key={s.id}
                onClick={() => toggleService(s.id)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  form.assigned_service_ids.includes(s.id)
                    ? "border-dusk-500 bg-dusk-500 text-white"
                    : "border-dusk-200 text-dusk-600 hover:bg-dusk-50"
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && <p className="text-sm text-clay-500 font-medium">{error}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "Adding…" : "Add staff member"}
        </Button>
      </div>
    </form>
  );
}

export default function StaffPage() {
  const [staff, setStaff] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  function load() {
    setLoading(true);
    Promise.all([staffApi.list(), serviceApi.list()])
      .then(([staffRes, servicesRes]) => {
        setStaff(staffRes.data);
        setServices(servicesRes.data);
      })
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function handleSubmit(payload) {
    setSaving(true);
    setFormError("");
    try {
      await staffApi.create(payload);
      setShowForm(false);
      load();
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      let msg = err.response?.data?.detail;
      if (Array.isArray(apiErrors) && apiErrors.length > 0) {
        msg = apiErrors.map((e) => e.msg).join(", ");
      }
      setFormError(msg || "An account with this email already exists.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(member) {
    await staffApi.update(member.id, { is_active: !member.is_active });
    load();
  }

  async function handleDelete(id) {
    if (!confirm("Remove this staff member? This cannot be undone.")) return;
    await staffApi.remove(id);
    load();
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Staff</h1>
          <p className="text-sm text-dusk-500">Manage your team and what services they handle.</p>
        </div>
        <Button onClick={() => { setFormError(""); setShowForm(true); }}>Add staff member</Button>
      </div>

      {showForm && (
        <Card className="p-5">
          <h2 className="mb-4 font-display text-base font-semibold text-ink">New staff member</h2>
          <StaffForm services={services} onSubmit={handleSubmit} onCancel={() => setShowForm(false)} saving={saving} error={formError} />
        </Card>
      )}

      {staff.length === 0 ? (
        <Card>
          <EmptyState
            title="No staff yet"
            description="Add team members so you can assign them to services and appointments."
            action={<Button onClick={() => setShowForm(true)}>Add your first staff member</Button>}
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {staff.map((s) => (
            <Card key={s.id} className="flex flex-col gap-2 p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-display text-base font-semibold text-ink">{s.user.full_name}</h3>
                  {s.position && <p className="text-xs text-dusk-500">{s.position}</p>}
                </div>
                <Badge tone={s.is_active ? "success" : "default"}>{s.is_active ? "Active" : "Inactive"}</Badge>
              </div>
              <p className="text-sm text-dusk-500">{s.user.email}</p>
              <div className="mt-3 flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => toggleActive(s)}>
                  {s.is_active ? "Deactivate" : "Activate"}
                </Button>
                <Button variant="danger" className="flex-1" onClick={() => handleDelete(s.id)}>
                  Remove
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
