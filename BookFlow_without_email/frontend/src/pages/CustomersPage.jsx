import { useEffect, useState } from "react";
import { customerApi } from "../api/resources";
import { Button, Card, Input, Textarea, Spinner, EmptyState, Badge } from "../components/ui";
import { StatusBadge } from "../components/appointment-ui";

function CustomerForm({ initial, onSubmit, onCancel, saving, error }) {
  const [form, setForm] = useState(initial || { full_name: "", email: "", phone: "", notes: "", default_password: "" });
  const isNew = !initial?.id;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(form);
      }}
      className="flex flex-col gap-4"
    >
      <Input
        label="Full name"
        required
        value={form.full_name}
        onChange={(e) => setForm({ ...form, full_name: e.target.value })}
      />
      <div className="grid grid-cols-2 gap-4">
        <Input label="Email" type="email" value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Input label="Phone" value={form.phone || ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
      </div>
      {isNew && (
        <Input
          label="Default Login Password (Optional)"
          type="password"
          minLength={8}
          placeholder="At least 8 characters for customer login"
          value={form.default_password || ""}
          onChange={(e) => setForm({ ...form, default_password: e.target.value })}
        />
      )}
      <Textarea
        label="Notes"
        rows={3}
        value={form.notes || ""}
        onChange={(e) => setForm({ ...form, notes: e.target.value })}
        placeholder="Preferences, allergies, anything worth remembering…"
      />

      {error && <p className="text-sm text-clay-500 font-medium">{error}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save customer"}
        </Button>
      </div>
    </form>
  );
}

function HistoryPanel({ customer, onClose }) {
  const [history, setHistory] = useState(null);

  useEffect(() => {
    customerApi.history(customer.id).then(({ data }) => setHistory(data));
  }, [customer.id]);

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-semibold text-ink">History — {customer.full_name}</h2>
        <button onClick={onClose} className="text-sm text-dusk-500 hover:underline">
          Close
        </button>
      </div>
      {history === null ? (
        <div className="flex justify-center py-6">
          <Spinner />
        </div>
      ) : history.length === 0 ? (
        <p className="mt-4 text-sm text-dusk-400">No past appointments yet.</p>
      ) : (
        <div className="mt-4 divide-y divide-dusk-50">
          {history.map((h) => (
            <div key={h.id} className="flex items-center justify-between py-3">
              <div>
                <div className="text-sm font-medium text-ink">{h.service_name || "Service"}</div>
                <div className="text-xs text-dusk-500">
                  {new Date(h.start_time).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
                  {h.staff_name ? ` · ${h.staff_name}` : ""}
                </div>
              </div>
              <StatusBadge status={h.status} />
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [historyFor, setHistoryFor] = useState(null);

  function load(searchTerm = search) {
    setLoading(true);
    customerApi
      .list(searchTerm)
      .then(({ data }) => setCustomers(data))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSearchSubmit(e) {
    e.preventDefault();
    load(search);
  }

  async function handleSubmit(payload) {
    setSaving(true);
    setFormError("");
    try {
      if (editing?.id) {
        await customerApi.update(editing.id, payload);
      } else {
        await customerApi.create(payload);
      }
      setEditing(null);
      load();
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      let msg = err.response?.data?.detail;
      if (Array.isArray(apiErrors) && apiErrors.length > 0) {
        msg = apiErrors.map((e) => e.msg).join(", ");
      }
      setFormError(msg || "Failed to save customer. Email may already exist.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Delete this customer record?")) return;
    await customerApi.remove(id);
    load();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Customers</h1>
          <p className="text-sm text-dusk-500">People who book with your business.</p>
        </div>
        <Button onClick={() => { setFormError(""); setEditing({}); }}>Add customer</Button>
      </div>

      <form onSubmit={handleSearchSubmit} className="flex gap-2">
        <Input
          className="max-w-sm"
          placeholder="Search by name, email, or phone"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Button type="submit" variant="outline">
          Search
        </Button>
      </form>

      {editing !== null && (
        <Card className="p-5">
          <h2 className="mb-4 font-display text-base font-semibold text-ink">
            {editing?.id ? "Edit customer" : "New customer"}
          </h2>
          <CustomerForm initial={editing?.id ? editing : null} onSubmit={handleSubmit} onCancel={() => setEditing(null)} saving={saving} error={formError} />
        </Card>
      )}

      {historyFor && <HistoryPanel customer={historyFor} onClose={() => setHistoryFor(null)} />}

      {loading ? (
        <div className="flex h-40 items-center justify-center">
          <Spinner />
        </div>
      ) : customers.length === 0 ? (
        <Card>
          <EmptyState
            title="No customers found"
            description="Add customers as they come in, or adjust your search."
            action={<Button onClick={() => setEditing({})}>Add your first customer</Button>}
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-dusk-50 text-xs uppercase tracking-wide text-dusk-500">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Contact</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dusk-50">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="px-5 py-3 font-medium text-ink">{c.full_name}</td>
                  <td className="px-5 py-3 text-dusk-500">{c.email || c.phone || "—"}</td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" onClick={() => setHistoryFor(c)}>
                        History
                      </Button>
                      <Button variant="outline" onClick={() => setEditing(c)}>
                        Edit
                      </Button>
                      <Button variant="danger" onClick={() => handleDelete(c.id)}>
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
