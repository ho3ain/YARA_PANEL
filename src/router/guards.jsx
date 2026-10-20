import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Typography } from "@mui/material";

import { useAuth } from "../context/AuthContext";
import ForbiddenPage from "../pages/Errors/ForbiddenPage";
import { usePermission, defaultWorkspacePath } from "../auth/access";

/**
 * Route guards are UX-level authorization (hide screens the user cannot use).
 * EVERY API request stays authorized server-side — these guards never are
 * the security boundary (see OPS-023 report, direct-request security note).
 */
export function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Typography color="text.secondary">در حال بررسی نشست…</Typography>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (user.must_change_password === true && location.pathname !== "/account/password") {
    return <Navigate to="/account/password" replace />;
  }

  return children ?? <Outlet />;
}

/** Role-gated workspace segment (roles come from the verified /auth/me). */
export function RequireRole({ roles, children }) {
  const { user } = useAuth();

  if (!roles.includes(user?.role)) {
    return <ForbiddenPage reason="این فضای کاری برای نقش شما باز نیست." />;
  }

  return children ?? <Outlet />;
}

/** Permission-gated segment — mirrors the backend ALL-required semantics. */
export function RequirePermission({ codes, children }) {
  const allowed = usePermission(...codes);
  const { user } = useAuth();

  if (!allowed) {
    return (
      <ForbiddenPage reason="برای این بخش مجوز کافی ندارید." fallbackPath={defaultWorkspacePath(user?.role)} />
    );
  }

  return children ?? <Outlet />;
}
