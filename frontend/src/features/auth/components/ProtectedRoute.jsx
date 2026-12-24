import { Navigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";

/**
 * UX-level Route Guard based on verified session from GET /api/me.
 * Final data authorization is enforced by Backend RBAC & PostgreSQL RLS.
 */
export function ProtectedRoute({ allowedRoles, children }) {
  const { profile, isAuthenticated, isInitializing, isInactiveAccount } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-canvas">
        <div className="flex items-center gap-3 rounded-full border border-border-default bg-bg-surface px-5 py-3 shadow-bento">
          <Loader2 className="h-4 w-4 animate-spin text-brand-primary" aria-hidden="true" />
          <span className="text-[14px] font-medium text-fg-secondary">
            Memverifikasi sesi...
          </span>
        </div>
      </div>
    );
  }

  if (isInactiveAccount) {
    return <Navigate to="/account-inactive" replace />;
  }

  if (!isAuthenticated || !profile) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (profile.status !== "active") {
    return <Navigate to="/account-inactive" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    return <Navigate to="/403" replace />;
  }

  return children;
}
