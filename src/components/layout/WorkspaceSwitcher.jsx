import { MenuItem, TextField } from "@mui/material";
import { useNavigate, useLocation } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { workspacesForRole, defaultWorkspacePath } from "../../auth/access";

/**
 * Shows ONLY the workspaces the signed-in role can actually reach (derived
 * from the verified /auth/me role). A patient/caregiver (mobile-app roles)
 * gets no workspace entry here — the operations panel is not their surface.
 */
export default function WorkspaceSwitcher() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const allowed = workspacesForRole(user?.role);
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
        if (target) navigate(target.path);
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
