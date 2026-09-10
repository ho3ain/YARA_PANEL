import { IconButton, Avatar } from "@mui/material";
import LogoutIcon from "@mui/icons-material/Logout";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";

/**
 * No unread badge yet: the real unread-count endpoint will be wired with the
 * data layer — a hard-coded count would be fabricated data.
 */
export default function Topbar() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="h-16 bg-white border-b flex items-center justify-between px-6">
      <div className="font-semibold text-lg">
        داشبورد داروخانه
      </div>

      <div className="flex items-center gap-4">
        <Avatar sx={{ width: 34, height: 34 }}>
          ی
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
