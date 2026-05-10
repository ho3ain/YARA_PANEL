import LogoutIcon from "@mui/icons-material/Logout";
import NotificationsIcon from "@mui/icons-material/Notifications";
import { IconButton, Badge, Avatar } from "@mui/material";

export default function Topbar() {

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    window.location.href = "/login";
  };

  return (
    <div className="h-16 bg-white border-b flex items-center justify-between px-6">

      <div className="font-semibold text-lg">
        Pharmacist Dashboard
      </div>

      <div className="flex items-center gap-4">

        <IconButton>

          <Badge badgeContent={3} color="error">

            <NotificationsIcon />

          </Badge>

        </IconButton>

        <Avatar
          sx={{ width: 34, height: 34 }}
        >
          P
        </Avatar>

        <IconButton onClick={handleLogout}>
          <LogoutIcon />
        </IconButton>

      </div>

    </div>
  );
}
