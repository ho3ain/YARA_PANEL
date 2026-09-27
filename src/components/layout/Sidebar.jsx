import { Link, useLocation } from "react-router-dom";
import DashboardIcon from "@mui/icons-material/Dashboard";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import InboxIcon from "@mui/icons-material/Inbox";
import SupportAgentIcon from "@mui/icons-material/SupportAgent";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import ArticleIcon from "@mui/icons-material/Article";
import CategoryIcon from "@mui/icons-material/Category";
import NotificationsIcon from "@mui/icons-material/Notifications";
import BarChartIcon from "@mui/icons-material/BarChart";
import GroupWorkIcon from "@mui/icons-material/GroupWork";
import TimelineIcon from "@mui/icons-material/Timeline";
import CampaignIcon from "@mui/icons-material/Campaign";
import AddIcon from "@mui/icons-material/Add";
import LocalPharmacyIcon from "@mui/icons-material/LocalPharmacy";
import PersonIcon from "@mui/icons-material/Person";
import PeopleIcon from "@mui/icons-material/People";
import ForumIcon from "@mui/icons-material/Forum";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import VerifiedIcon from "@mui/icons-material/Verified";
import RefreshIcon from "@mui/icons-material/Refresh";
import ConnectWithoutContactIcon from "@mui/icons-material/ConnectWithoutContact";
import BookmarkIcon from "@mui/icons-material/Bookmark";

import { useAuth } from "../../context/AuthContext";
import { workspacesForRole } from "../../auth/access";

/**
 * Permission-aware navigation (OPS-023): an entry renders only when the
 * signed-in role/permission set actually grants it. Navigation visibility is
 * UX — the matching route guard and the backend remain the authorization.
 */
const NAV_BY_WORKSPACE = {
  pharmacy: [
    { label: "داشبورد", path: "/pharmacy", icon: <DashboardIcon fontSize="small" /> },
    {
      label: "نسخه‌ها",
      path: "/pharmacy/prescriptions",
      icon: <ReceiptLongIcon fontSize="small" />,
    },
    {
      label: "ثبت نسخه",
      path: "/pharmacy/prescriptions/create",
      icon: <AddIcon fontSize="small" />,
    },
    {
      label: "قالب‌های نسخه",
      path: "/pharmacy/prescription-templates",
      icon: <BookmarkIcon fontSize="small" />,
    },
    {
      label: "درخواست‌های تمدید",
      path: "/pharmacy/refill-requests",
      icon: <RefreshIcon fontSize="small" />,
    },
    {
      label: "بیماران متصل",
      path: "/pharmacy/connections",
      icon: <ConnectWithoutContactIcon fontSize="small" />,
    },
    {
      label: "کارکنان داروخانه",
      path: "/pharmacy/staff",
      icon: <PeopleIcon fontSize="small" />,
    },
    {
      label: "پروفایل داروخانه",
      path: "/pharmacy/pharmacy-profile",
      icon: <LocalPharmacyIcon fontSize="small" />,
    },
    {
      label: "پروفایل کاربر",
      path: "/pharmacy/user-profile",
      icon: <PersonIcon fontSize="small" />,
    },
  ],
  admin: [
    { label: "نمای کلی", path: "/admin", icon: <DashboardIcon fontSize="small" /> },
    { label: "کاربران", path: "/admin/users", icon: <PeopleIcon fontSize="small" /> },
    { label: "مقاله‌ها", path: "/admin/content", icon: <ArticleIcon fontSize="small" /> },
    { label: "تاکسونومی", path: "/admin/content/taxonomy", icon: <CategoryIcon fontSize="small" /> },
    { label: "سگمنت‌ها", path: "/admin/content/segments", icon: <GroupWorkIcon fontSize="small" /> },
    { label: "سفرهای سلامت", path: "/admin/content/journeys", icon: <TimelineIcon fontSize="small" /> },
    { label: "کمپین‌ها", path: "/admin/content/campaigns", icon: <CampaignIcon fontSize="small" /> },
    { label: "حسابرسی", path: "/admin/audit", icon: <FactCheckIcon fontSize="small" /> },
    { label: "تحلیل عملیات", path: "/admin/analytics", icon: <BarChartIcon fontSize="small" /> },
    { label: "اعلان‌ها", path: "/admin/notifications", icon: <NotificationsIcon fontSize="small" /> },
    { label: "سازمان‌ها", path: "/admin/organizations", icon: <AccountBalanceIcon fontSize="small" /> },
    { label: "صف تأیید", path: "/admin/verifications", icon: <VerifiedIcon fontSize="small" /> },
    { label: "مدیریت پشتیبانی", path: "/admin/support", icon: <SupportAgentIcon fontSize="small" /> },
  ],
  support: [
    { label: "فضای کاری پشتیبانی", path: "/support", icon: <DashboardIcon fontSize="small" /> },
    { label: "صندوق تیکت‌ها", path: "/support/tickets", icon: <InboxIcon fontSize="small" /> },
    { label: "پرسش‌های متداول", path: "/support/faq", icon: <HelpOutlineIcon fontSize="small" /> },
  ],
  doctor: [
    { label: "فضای کاری پزشک", path: "/doctor", icon: <DashboardIcon fontSize="small" /> },
    { label: "بیماران من", path: "/doctor/patients", icon: <PeopleIcon fontSize="small" /> },
    { label: "گفتگوها", path: "/doctor/messages", icon: <ForumIcon fontSize="small" /> },
    { label: "پروفایل پزشک", path: "/doctor/profile", icon: <PersonIcon fontSize="small" /> },
  ],
};

export default function Sidebar() {
  const location = useLocation();
  const { user } = useAuth();

  // Navigation is role-aware: entries render only for workspaces the
  // signed-in role may actually enter (the route guard re-checks anyway).
  const workspaceKey = location.pathname.split("/")[1];
  const roleAllowedHere = workspacesForRole(user?.role).some((w) => w.key === workspaceKey);
  // OPS-123.7: راهنما در همهٔ کارپوشه‌ها — صفحه‌ای با منابع واقعی، نه placehobder.
  const items = roleAllowedHere
    ? [
        ...(NAV_BY_WORKSPACE[workspaceKey] ?? []),
        { label: "راهنما", path: "/help", icon: <HelpOutlineIcon fontSize="small" /> },
      ]
    : [];

  return (
    <div className="w-64 h-screen bg-white border-r flex flex-col">
      <div className="p-6 text-xl font-bold border-b">
        پلتفرم عملیات یارا
      </div>

      <nav className="p-4 space-y-1 overflow-y-auto flex-1" aria-label="ناوبری اصلی">
        {items.map((item) => {
          const active =
            item.path === `/${workspaceKey}`
              ? location.pathname === item.path
              : location.pathname.startsWith(item.path);

          return (
            <Link
              key={item.path}
              to={item.path}
              aria-current={active ? "page" : undefined}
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
        {items.length === 0 && (
          <p className="px-4 py-3 text-xs text-gray-400">
            {user ? "بخشی برای این فضای کاری فعال نیست." : ""}
          </p>
        )}
      </nav>

      <div className="p-4 border-t text-xs text-gray-400">
        یارا — نسخهٔ عملیاتی
      </div>
    </div>
  );
}
