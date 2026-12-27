import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useBusiness } from "../context/BusinessContext";
import { Spinner } from "./ui";

export function BusinessGate() {
  const { user } = useAuth();
  const { loading, needsSetup } = useBusiness();

  if (user?.role === "customer") {
    return <Navigate to="/app/home" replace />;
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <Spinner />
      </div>
    );
  }

  if (needsSetup && user?.role === "business_owner") {
    return <Navigate to="/app/onboarding" replace />;
  }

  return <Outlet />;
}
