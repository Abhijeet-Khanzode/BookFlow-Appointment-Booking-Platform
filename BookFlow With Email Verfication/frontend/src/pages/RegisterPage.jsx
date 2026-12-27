import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../layouts/AuthLayout";
import { Button, Input, Select } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { authApi } from "../api/auth";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    phone: "",
    role: "business_owner",
  });

  // OTP State
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [otpError, setOtpError] = useState("");
  const [otpInfo, setOtpInfo] = useState("");
  const [resendTimer, setResendTimer] = useState(0);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let timer;
    if (resendTimer > 0) {
      timer = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendTimer]);

  const handleSendOtp = async () => {
    if (!form.email || !form.email.includes("@")) {
      setOtpError("Please enter a valid email address first.");
      return;
    }

    setOtpError("");
    setOtpInfo("");
    setOtpSending(true);

    try {
      const { data } = await authApi.sendOtp(form.email);
      setOtpSent(true);
      setResendTimer(60);
      setOtpInfo(data.message || `Verification OTP code sent to ${form.email}. Please check your email.`);
    } catch (err) {
      setOtpError(err.response?.data?.detail || "Failed to send OTP code. Please check your email.");
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpCode || otpCode.length < 4) {
      setOtpError("Please enter the 6-digit OTP code sent to your email.");
      return;
    }

    setOtpError("");
    setOtpInfo("");
    setOtpVerifying(true);

    try {
      const { data } = await authApi.verifyOtp(form.email, otpCode);
      // console.log(data.message)
      if (data.is_verified) {
        setIsVerified(true);
        setOtpInfo("✅ Email verified successfully!");
      }
    } catch (err) {
      setOtpError(err.response?.data?.detail || "Invalid or expired OTP code.");
    } finally {
      setOtpVerifying(false);
    }
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!isVerified) {
      setError("Please verify your email address using the OTP code before creating your account.");
      return;
    }

    setLoading(true);
    try {
      const user = await register(form);
      const destination =
        user.role === "business_owner"
          ? "/app/onboarding"
          : user.role === "customer"
            ? "/app/home"
            : "/app/dashboard";
      navigate(destination, { replace: true });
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

        {/* Email with Real-time OTP Verification */}
        <div>
          <label htmlFor="email" className="block text-xs font-semibold text-dusk-600 mb-1">
            Email Address *
          </label>
          <div className="flex gap-2">
            <input
              id="email"
              type="email"
              required
              disabled={isVerified || otpSending}
              value={form.email}
              onChange={(e) => {
                setForm({ ...form, email: e.target.value });
                setIsVerified(false);
                setOtpSent(false);
                setOtpError("");
                setOtpInfo("");
              }}
              placeholder="you@business.com"
              className={`flex-1 rounded-lg border px-3 py-2 text-sm transition-all focus:outline-none ${isVerified
                ? "border-emerald-500 bg-emerald-50/50 text-emerald-900 font-medium"
                : "border-dusk-200 bg-white text-ink focus:border-sage-500 focus:ring-1 focus:ring-sage-500"
                }`}
            />
            {isVerified ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-100 px-3 py-2 text-xs font-bold text-emerald-800 border border-emerald-300 shrink-0">
                ✅ Verified
              </span>
            ) : (
              <Button
                type="button"
                variant="outline"
                disabled={otpSending || resendTimer > 0 || !form.email}
                onClick={handleSendOtp}
                className="shrink-0 text-xs py-2 px-3 font-semibold"
              >
                {otpSending
                  ? "Sending..."
                  : resendTimer > 0
                    ? `Resend in ${resendTimer}s`
                    : otpSent
                      ? "Resend OTP"
                      : "Send OTP"}
              </Button>
            )}
          </div>

          {/* OTP Code Input Box when OTP is sent */}
          {otpSent && !isVerified && (
            <div className="mt-3 p-3.5 rounded-xl bg-gradient-to-r from-sage-50/80 to-dusk-50/80 border border-sage-200 flex flex-col gap-2 animate-fadeIn">
              <div className="text-xs font-semibold text-dusk-700 flex items-center justify-between">
                <span>Enter 6-Digit Email Verification Code:</span>
                <span className="text-[11px] text-dusk-400 font-normal">Check your inbox</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="e.g. 482915"
                  className="w-36 rounded-lg border border-dusk-200 px-3 py-1.5 text-center text-base font-mono font-bold tracking-widest bg-white text-ink focus:border-sage-500 focus:outline-none"
                />
                <Button
                  type="button"
                  disabled={otpVerifying || otpCode.length < 4}
                  onClick={handleVerifyOtp}
                  className="py-1.5 px-4 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {otpVerifying ? "Verifying..." : "Verify OTP"}
                </Button>
              </div>
            </div>
          )}

          {/* OTP Info & Error Banners */}
          {otpInfo && (
            <p className="mt-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200/80">
              {otpInfo}
            </p>
          )}
          {otpError && (
            <p className="mt-1.5 text-xs font-medium text-clay-600 bg-clay-50 px-2.5 py-1 rounded-md border border-clay-200">
              ⚠️ {otpError}
            </p>
          )}
        </div>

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
          disabled={loading || !isVerified}
          className={`mt-2 w-full py-2.5 font-bold transition-all ${isVerified
            ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-md"
            : "bg-dusk-200 text-dusk-500 cursor-not-allowed"
            }`}
        >
          {loading ? "Creating account…" : isVerified ? "Create account" : "🔒 Verify Email via OTP to Create Account"}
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
