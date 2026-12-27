import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { AuthLayout } from "../layouts/AuthLayout";
import { Button, Input } from "../components/ui";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [form, setForm] = useState({
    email: location.state?.email || "",
    password: "",
  });
  const [successMessage, setSuccessMessage] = useState(location.state?.successMessage || "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (location.state?.successMessage) {
      setSuccessMessage(location.state.successMessage);
    }
  }, [location.state]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      const targetPath = user?.role === "customer"
        ? "/app/home"
        : (location.state?.from && !location.state.from.includes("/app/home") ? location.state.from : "/app/dashboard");
      navigate(targetPath, { replace: true });
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to sign in. Check your credentials.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to manage your bookings">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {successMessage && (
          <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 p-3 rounded-lg border border-emerald-200 flex items-center gap-2 animate-fadeIn">
            <span>✓</span>
            <span>{successMessage}</span>
          </div>
        )}

        <Input
          id="email"
          label="Email"
          type="email"
          required
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          placeholder="you@business.com"
        />
        <Input
          id="password"
          label="Password"
          type="password"
          required
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          placeholder="••••••••"
        />
        {error && <p className="text-sm font-medium text-clay-600 bg-clay-50 p-2.5 rounded-lg border border-clay-200">{error}</p>}
        <Button type="submit" disabled={loading} className="mt-2 w-full font-bold">
          {loading ? "Signing in..." : "Sign in"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-dusk-500">
        Don't have an account?{" "}
        <Link to="/register" className="font-medium text-dusk-600 hover:underline">
          Create one
        </Link>
      </p>
    </AuthLayout>
  );
}
