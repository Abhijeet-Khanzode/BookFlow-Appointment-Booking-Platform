import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Spinner } from "../components/ui";

import { ForceChangePasswordModal } from "./ForceChangePasswordModal";

export function ProtectedRoute({ children, allowRoles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <Spinner />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (user.must_change_password) {
    return <ForceChangePasswordModal />;
  }

  if (allowRoles && !allowRoles.includes(user.role)) {
    const fallback = user.role === "customer" ? "/app/home" : "/app/dashboard";
    return <Navigate to={fallback} replace />;
  }

  return children;
}
