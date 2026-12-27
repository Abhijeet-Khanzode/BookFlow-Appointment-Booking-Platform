import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../layouts/AuthLayout";
import { Button, Input, Select } from "../components/ui";
import { authApi } from "../api/auth";

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    phone: "",
    role: "business_owner",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await authApi.register(form);
      // Redirect to login page with success state
      navigate("/login", {
        replace: true,
        state: {
          successMessage: "Account created successfully! Please sign in to continue.",
          email: form.email,
        },
      });
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to create your account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Create your account" subtitle="Set up your workspace in minutes">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          id="full_name"
          label="Full name"
          required
          value={form.full_name}
          onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          placeholder="Jane Doe"
        />

        <Input
          id="email"
          label="Email Address"
          type="email"
          required
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          placeholder="you@business.com"
        />

        <Input
          id="phone"
          label="Phone (optional)"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          placeholder="+1 555 000 0000"
        />

        <Input
          id="password"
          label="Password"
          type="password"
          required
          minLength={8}
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          placeholder="At least 8 characters"
        />

        <Select
          id="role"
          label="I'm signing up as"
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
        >
          <option value="business_owner">A business owner setting up my workspace</option>
          <option value="customer">A customer booking appointments</option>
        </Select>

        {error && <p className="text-sm font-medium text-clay-600 bg-clay-50 p-2.5 rounded-lg border border-clay-200">{error}</p>}

        <Button
          type="submit"
          disabled={loading}
          className="mt-2 w-full py-2.5 font-bold transition-all bg-emerald-600 hover:bg-emerald-700 text-white shadow-md"
        >
          {loading ? "Creating account..." : "Create account"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-dusk-500">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-dusk-600 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
