import { useEffect, useState } from "react";
import { serviceApi } from "../api/resources";
import { Button, Card, Input, Textarea, Spinner, EmptyState, Badge } from "../components/ui";
import { useAuth } from "../context/AuthContext";

function ServiceForm({ initial, onSubmit, onCancel, saving }) {
  const [form, setForm] = useState(
    initial || { name: "", description: "", duration_minutes: 30, price: "0", is_active: true }
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ ...form, duration_minutes: Number(form.duration_minutes), price: Number(form.price) });
      }}
      className="flex flex-col gap-4"
    >
      <Input
        label="Service name"
        required
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        placeholder="Deep Tissue Massage"
      />
      <Textarea
        label="Description"
        rows={3}
        value={form.description || ""}
        onChange={(e) => setForm({ ...form, description: e.target.value })}
        placeholder="What does this service include?"
      />
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Duration (minutes)"
          type="number"
          min={5}
          max={480}
          required
          value={form.duration_minutes}
          onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
        />
        <Input
          label="Price (₹)"
          type="number"
          min={0}
          step="0.01"
          required
          value={form.price}
          onChange={(e) => setForm({ ...form, price: e.target.value })}
        />
      </div>
      <label className="flex items-center gap-2 text-sm text-ink-soft">
        <input
          type="checkbox"
          checked={form.is_active}
          onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
          className="h-4 w-4 rounded border-dusk-300 text-dusk-500"
        />
        Active — available for booking
      </label>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save service"}
        </Button>
      </div>
    </form>
  );
}

export default function ServicesPage() {
  const { user } = useAuth();
  const isOwner = user?.role === "business_owner";
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // null = closed, {} = new, {...} = edit
  const [saving, setSaving] = useState(false);

  function load() {
    setLoading(true);
    serviceApi
      .list()
      .then(({ data }) => setServices(data))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function handleSubmit(payload) {
    setSaving(true);
    try {
      if (editing?.id) {
        await serviceApi.update(editing.id, payload);
      } else {
        await serviceApi.create(payload);
      }
      setEditing(null);
      load();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Delete this service? This cannot be undone.")) return;
    await serviceApi.remove(id);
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
          <h1 className="font-display text-2xl font-semibold text-ink">Services</h1>
          <p className="text-sm text-dusk-500">What your business offers, with duration and price.</p>
        </div>
        {isOwner && <Button onClick={() => setEditing({})}>Add service</Button>}
      </div>

      {editing !== null && isOwner && (
        <Card className="p-5">
          <h2 className="mb-4 font-display text-base font-semibold text-ink">
            {editing?.id ? "Edit service" : "New service"}
          </h2>
          <ServiceForm initial={editing?.id ? editing : null} onSubmit={handleSubmit} onCancel={() => setEditing(null)} saving={saving} />
        </Card>
      )}

      {services.length === 0 ? (
        <Card>
          <EmptyState
            title="No services yet"
            description="Add the services your business offers so customers and staff can book them."
            action={isOwner && <Button onClick={() => setEditing({})}>Add your first service</Button>}
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <Card key={s.id} className="flex flex-col gap-2 p-5">
              <div className="flex items-start justify-between">
                <h3 className="font-display text-base font-semibold text-ink">{s.name}</h3>
                <Badge tone={s.is_active ? "success" : "default"}>{s.is_active ? "Active" : "Inactive"}</Badge>
              </div>
              {s.description && <p className="text-sm text-dusk-500">{s.description}</p>}
              <div className="mt-1 flex items-center gap-3 text-sm text-ink-soft">
                <span>{s.duration_minutes} min</span>
                <span>·</span>
                <span className="font-semibold text-ember-600">₹{Number(s.price).toFixed(2)}</span>
              </div>
              {isOwner && (
                <div className="mt-3 flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => setEditing(s)}>
                    Edit
                  </Button>
                  <Button variant="danger" className="flex-1" onClick={() => handleDelete(s.id)}>
                    Delete
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
