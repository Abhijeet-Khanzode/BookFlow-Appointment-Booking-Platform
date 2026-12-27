import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Input, Select, Card } from "../components/ui";
import { businessApi } from "../api/resources";
import { useBusiness } from "../context/BusinessContext";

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

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { refreshBusiness } = useBusiness();
  const [form, setForm] = useState({
    name: "",
    tagline: "",
    business_type: "salon",
    address: "",
    phone: "",
    email: "",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await businessApi.create(form);
      await refreshBusiness();
      navigate("/app/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to create your business.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-4 py-10">
      <Card className="w-full max-w-lg p-8">
        <h1 className="font-display text-2xl font-semibold text-ink">Set up your workspace</h1>
        <p className="mt-1 text-sm text-dusk-500">
          Tell us about your business. You can update these details any time from Settings.
        </p>
        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          <Input
            label="Business name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Glow Salon & Spa"
          />
          <Input
            label="Tagline (optional)"
            value={form.tagline}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            placeholder="Where beauty meets care"
          />
          <Select
            label="Business type"
            value={form.business_type}
            onChange={(e) => setForm({ ...form, business_type: e.target.value })}
          >
            {BUSINESS_TYPES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+1 555 000 0000"
            />
            <Input
              label="Business email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="hello@business.com"
            />
          </div>
          <Input
            label="Address"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="123 Main Street, Springfield"
          />
          {error && <p className="text-sm text-clay-500">{error}</p>}
          <Button type="submit" disabled={loading} className="mt-2 w-full">
            {loading ? "Setting up…" : "Create workspace"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
