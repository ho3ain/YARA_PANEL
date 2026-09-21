import { MenuItem, TextField } from "@mui/material";
import { useNavigate, useLocation } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { workspacesForUser, defaultWorkspacePath } from "../../auth/access";
import { clearSessionCache } from "../../app/queryClient";

/**
 * Shows ONLY the workspaces the signed-in user can actually reach — the list
 * comes from the SERVER (GET /auth/me `workspaces`, derived from the verified
 * role; SUPER-ADMIN FOUNDATION §3). A patient/caregiver (mobile-app roles)
 * gets no workspace entry here — the operations panel is not their surface.
 * Switching never logs out and never leaks the previous workspace's data:
 * the query cache is cleared and the target workspace refetches from the
 * server under its own authorization.
 */
export default function WorkspaceSwitcher() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const allowed = workspacesForUser(user);
  const current = allowed.find((w) => location.pathname.startsWith(w.path));

  if (allowed.length === 0) {
    return null;
  }

  return (
    <TextField
      select
      size="small"
      label="فضای کاری"
      value={current?.key ?? ""}
      onChange={(e) => {
        const target = allowed.find((w) => w.key === e.target.value);
        if (!target || target.path === location.pathname) return;
        // SUPER-ADMIN FOUNDATION §14 — leave no stale workspace data behind:
        // drop the cached queries (the session tokens/AuthContext are NOT
        // touched, so no unwanted logout) and navigate; the new workspace
        // refetches everything under its own server-side authorization.
        clearSessionCache();
        navigate(target.path);
      }}
      sx={{ minWidth: 170 }}
      aria-label="تغییر فضای کاری"
    >
      {allowed.map((w) => (
        <MenuItem key={w.key} value={w.key}>
          {w.label}
        </MenuItem>
      ))}
    </TextField>
  );
}

export { defaultWorkspacePath };
