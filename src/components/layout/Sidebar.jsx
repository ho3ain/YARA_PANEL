import { Link, useLocation } from "react-router-dom";
import DashboardIcon from "@mui/icons-material/Dashboard";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import AddIcon from "@mui/icons-material/Add";
import LocalPharmacyIcon from "@mui/icons-material/LocalPharmacy";
import RefreshIcon from "@mui/icons-material/Refresh";

export default function Sidebar() {
  const location = useLocation();

  const menu = [
    {
      label: "Dashboard",
      path: "/dashboard",
      icon: <DashboardIcon fontSize="small" />
    },
    {
      label: "Prescriptions",
      path: "/prescriptions",
      icon: <ReceiptLongIcon fontSize="small" />
    },
    {
      label: "Create Prescription",
      path: "/prescriptions/create",
      icon: <AddIcon fontSize="small" />
    },
    {
      label: "Refill Requests",
      path: "/refill-requests",
      icon: <RefreshIcon fontSize="small" />
    },
    {
      label: "Pharmacy Profile",
      path: "/pharmacy-profile",
      icon: <LocalPharmacyIcon fontSize="small" />
    }
  ];

  const isActive = (path) => {
    return location.pathname.startsWith(path);
  };

  return (
    <div className="w-64 h-screen bg-white border-r flex flex-col">

      <div className="p-6 text-xl font-bold border-b">
        Pharmacy Panel
      </div>

      <nav className="p-4 space-y-1 overflow-y-auto flex-1">
        {menu.map((item) => {

          const active = isActive(item.path);

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition text-sm font-medium
              ${
                active
                  ? "bg-blue-100 text-blue-600"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t text-xs text-gray-400">
        Pharmacy SaaS v1
      </div>

    </div>
  );
}
