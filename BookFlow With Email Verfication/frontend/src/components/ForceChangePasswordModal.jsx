import { useState } from "react";
import { authApi } from "../api/auth";
import { useAuth } from "../context/AuthContext";
import { Button, Input } from "./ui";

export function ForceChangePasswordModal() {
  const { refreshUser } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setLoading(true);
    try {
      await authApi.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      await refreshUser();
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      let msg = err.response?.data?.detail;
      if (Array.isArray(apiErrors) && apiErrors.length > 0) {
        msg = apiErrors.map((e) => e.msg).join(", ");
      }
      setError(msg || "Failed to update password. Please check your default password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-xl border border-dusk-100 bg-white p-6 shadow-2xl">
        <div className="mb-4">
          <h2 className="font-display text-xl font-bold text-ink">Change Default Password</h2>
          <p className="mt-1 text-sm text-dusk-500">
            For security reasons, you must set a new permanent password before accessing your account.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="Current (Default) Password"
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="••••••••"
          />
          <Input
            label="New Password"
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="At least 8 characters"
          />
          <Input
            label="Confirm New Password"
            type="password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter new password"
          />

          {error && <p className="text-sm text-clay-500">{error}</p>}

          <Button type="submit" disabled={loading} className="mt-2 w-full">
            {loading ? "Updating Password..." : "Set New Password"}
          </Button>
        </form>
      </div>
    </div>
  );
}
