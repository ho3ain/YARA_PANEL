import { IconButton, Avatar } from "@mui/material";
import LogoutIcon from "@mui/icons-material/Logout";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import NotificationsBadge from "./NotificationsBadge";
import WorkspaceSwitcher from "./WorkspaceSwitcher";

/**
 * Identity (from the verified session), the workspace switcher (only allowed
 * workspaces), the REAL unread-notification badge and logout. No fake counts,
 * no invented identity initials beyond the role glyph.
 */
export default function Topbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="h-16 bg-white border-b flex items-center justify-between px-6">
      <div className="flex items-center gap-4">
        <WorkspaceSwitcher />
      </div>

      <div className="flex items-center gap-4">
        <NotificationsBadge />

        <Avatar sx={{ width: 34, height: 34 }} title={user?.email ?? ""}>
          {(user?.role ?? "?").charAt(0).toUpperCase()}
        </Avatar>

        <IconButton
          onClick={handleLogout}
          aria-label="خروج از حساب"
          title="خروج از حساب"
        >
          <LogoutIcon />
        </IconButton>
      </div>
    </div>
  );
}
