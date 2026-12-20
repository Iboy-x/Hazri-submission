import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { CenteredLoader } from "@/components/Loaders";

export function RequireAuth() {
  const { user, loading, needsOnboarding } = useAuth();
  const location = useLocation();

  if (loading) return <CenteredLoader />;

  if (!user) {
    return <Navigate to="/signin" state={{ from: location.pathname }} replace />;
  }

  if (needsOnboarding && location.pathname !== "/onboarding") {
    return <Navigate to="/onboarding" replace />;
  }

  return <Outlet />;
}
