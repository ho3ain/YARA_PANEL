import { Box, IconButton, Avatar } from "@mui/material";
import LogoutIcon from "@mui/icons-material/Logout";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import NotificationsBadge from "./NotificationsBadge";
import ThemeModeToggle from "./ThemeModeToggle";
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
    <Box
      sx={{
        height: 64,
        bgcolor: "background.paper",
        color: "text.primary",
        borderBottom: 1,
        borderColor: "divider",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        px: 3,
        flexShrink: 0,
      }}
    >
      <div className="flex items-center gap-4">
        <WorkspaceSwitcher />
      </div>

      <div className="flex items-center gap-4">
        <ThemeModeToggle />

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
    </Box>
  );
}
