import { Link, useLocation } from "react-router-dom";
import { Box, Typography } from "@mui/material";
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
import EventIcon from "@mui/icons-material/Event";
import PaymentsIcon from "@mui/icons-material/Payments";
import ScheduleIcon from "@mui/icons-material/Schedule";
import PolicyIcon from "@mui/icons-material/Policy";

import { useAuth } from "../../context/AuthContext";
import { workspacesForRole } from "../../auth/access";

/**
 * Permission-aware navigation (OPS-023): an entry renders only when the
 * signed-in role/permission set actually grants it. Navigation visibility is
 * UX — the matching route guard and the backend remain the authorization.
 */
const NAV_BY_WORKSPACE = {
  pharmacy: [
    { label: "تکمیل پرونده حرفهای", path: "/pharmacy/provider-onboarding", icon: <FactCheckIcon fontSize="small" /> },
    { label: "نمایه عمومی حرفهای", path: "/pharmacy/public-profile", icon: <PersonIcon fontSize="small" /> },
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
    {
      label: "صف مشاوره",
      path: "/pharmacy/consultation-lifecycle",
      icon: <ForumIcon fontSize="small" />,
    },
    {
      label: "بازبینی بالینی شرح‌حال",
      path: "/pharmacy/clinical-review",
      permission: "intake.clinical.review",
      icon: <FactCheckIcon fontSize="small" />,
    },
    {
      label: "میزکار تطبیق و نوبت‌دهی",
      path: "/pharmacy/matching-workspace",
      permission: "provider.matching.work",
      icon: <ConnectWithoutContactIcon fontSize="small" />,
    },
  ],
  admin: [
    { label: "نقش‌های بازبینی حرفه‌ای", path: "/admin/provider-roles", superOnly: true, permission: "provider.delegation.manage", icon: <FactCheckIcon fontSize="small" /> },
    { label: "الزامات خدمات حرفه‌ای", path: "/admin/provider-requirements", permission: "provider.catalog.manage", icon: <FactCheckIcon fontSize="small" /> },
    { label: "کاتالوگ تخصص و صلاحیت", path: "/admin/provider-catalog", permission: "provider.catalog.manage", icon: <FactCheckIcon fontSize="small" /> },
    { label: "کاتالوگ اقدامات بالینی", path: "/admin/clinical-interventions", permission: "service.catalog.manage", icon: <FactCheckIcon fontSize="small" /> },
    { label: "اکوسیستم چندمحوری خدمات", path: "/admin/service-ecosystem", permission: "service.catalog.manage", icon: <FactCheckIcon fontSize="small" /> },
    { label: "ممیزی پروانه و صلاحیت‌ها", path: "/admin/provider-licensure", permission: "provider.catalog.manage", icon: <FactCheckIcon fontSize="small" /> },
    { label: "پرونده‌های حرفه‌ای", path: "/admin/provider-reviews", permission: "provider.review.read", icon: <FactCheckIcon fontSize="small" /> },
    { label: "حاکمیت شرح‌حال و فرم‌ساز", path: "/admin/intake-governance", permission: "intake.topic.manage", icon: <FactCheckIcon fontSize="small" /> },
    { label: "ممیزی اشتراک داده", path: "/admin/data-sharing-audit", permission: "data_sharing.governance.read", icon: <VerifiedIcon fontSize="small" /> },
    { label: "حاکمیت موتور ایمنی", path: "/admin/safety-governance", permission: "safety.governance.read", icon: <VerifiedIcon fontSize="small" /> },
    { label: "عملیات تطبیق بالینی", path: "/admin/matching-operations", permission: "matching.operations.read", icon: <ConnectWithoutContactIcon fontSize="small" /> },
    { label: "عملیات رزرو", path: "/admin/booking-operations", permission: "booking.operations.read", icon: <EventIcon fontSize="small" /> },
    { label: "امور مالی رزرو", path: "/admin/booking-finance", permission: "booking.operations.read", icon: <PaymentsIcon fontSize="small" /> },
    { label: "زمان‌بندی و ظرفیت", path: "/admin/scheduling", permission: "booking.operations.read", icon: <ScheduleIcon fontSize="small" /> },
    { label: "سیاست‌های رزرو", path: "/admin/booking-policies", permission: "booking.operations.read", icon: <PolicyIcon fontSize="small" /> },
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
    {
      label: "چرخه مشاوره",
      path: "/admin/consultation-lifecycle",
      icon: <FactCheckIcon fontSize="small" />,
    },
    {
      label: "مرکز عملیات",
      path: "/admin/operations",
      icon: <FactCheckIcon fontSize="small" />,
    },
    {
      label: "درخواست‌های ایجاد جامعه",
      path: "/admin/community-applications",
      permission: "community.governance.manage",
      icon: <GroupWorkIcon fontSize="small" />,
    },
    {
      label: "مدیریت جامعه‌ها",
      path: "/admin/community-management",
      permission: "community.governance.manage",
      icon: <GroupWorkIcon fontSize="small" />,
    },
    {
      label: "مدیریت فید و ناشران",
      path: "/admin/community-feed",
      permission: "community.governance.manage",
      icon: <CategoryIcon fontSize="small" />,
    },
    {
      label: "گزارش‌ها و تخلفات جامعه",
      path: "/admin/community-reports",
      permission: "community.governance.manage",
      icon: <FactCheckIcon fontSize="small" />,
    },
    {
      label: "حسابرسی و اعتراضات نظارت",
      path: "/admin/community-moderation-audit",
      permission: "community.governance.manage",
      icon: <VerifiedIcon fontSize="small" />,
    },
    {
      label: "درختواره موضوعات و اکسپلور",
      path: "/admin/community-topics",
      permission: "community.topics.read",
      icon: <CategoryIcon fontSize="small" />,
    },
    {
      label: "مدیریت شلف‌ها و چینش اکسپلور",
      path: "/admin/community-shelves",
      permission: "community.shelves.manage",
      icon: <CategoryIcon fontSize="small" />,
    },
    {
      label: "کمپین‌های اسپانسر و تبلیغات",
      path: "/admin/community-campaigns",
      permission: "community.campaigns.manage",
      icon: <CampaignIcon fontSize="small" />,
    },
  ],
  support: [
    { label: "فضای کاری پشتیبانی", path: "/support", icon: <DashboardIcon fontSize="small" /> },
    { label: "صندوق تیکت‌ها", path: "/support/tickets", icon: <InboxIcon fontSize="small" /> },
    { label: "پرسش‌های متداول", path: "/support/faq", icon: <HelpOutlineIcon fontSize="small" /> },
  ],
  doctor: [
    { label: "تکمیل پرونده حرفهای", path: "/doctor/provider-onboarding", icon: <FactCheckIcon fontSize="small" /> },
    { label: "نمایه عمومی حرفهای", path: "/doctor/public-profile", icon: <PersonIcon fontSize="small" /> },
    { label: "فضای کاری پزشک", path: "/doctor", icon: <DashboardIcon fontSize="small" /> },
    { label: "تقویم و نوبت‌ها", path: "/doctor/calendar", icon: <EventIcon fontSize="small" /> },
    { label: "برنامه کاری و ظرفیت", path: "/doctor/schedule", icon: <ScheduleIcon fontSize="small" /> },
    { label: "بیماران من", path: "/doctor/patients", icon: <PeopleIcon fontSize="small" /> },
    { label: "گفتگوها", path: "/doctor/messages", icon: <ForumIcon fontSize="small" /> },
    {
      label: "بازبینی بالینی شرح‌حال",
      path: "/doctor/clinical-review",
      permission: "intake.clinical.review",
      icon: <FactCheckIcon fontSize="small" />,
    },
    {
      label: "میزکار تطبیق و نوبت‌دهی",
      path: "/doctor/matching-workspace",
      permission: "provider.matching.work",
      icon: <ConnectWithoutContactIcon fontSize="small" />,
    },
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
  const delegatedItems = (NAV_BY_WORKSPACE.admin ?? []).filter(item => (!item.superOnly || user?.role === "super_admin") && item.permission?.startsWith("provider.") && user?.permissions?.includes(item.permission));
  const items = roleAllowedHere
    ? [
        ...(workspaceKey !== "admin" ? delegatedItems : []),
        ...(NAV_BY_WORKSPACE[workspaceKey] ?? []).filter((item) => (!item.superOnly || user?.role === "super_admin") && (!item.permission || user?.permissions?.includes(item.permission))),
        { label: "راهنما", path: "/help", icon: <HelpOutlineIcon fontSize="small" /> },
      ]
    : delegatedItems;

  return (
    <Box
      sx={{
        width: 256,
        height: "100vh",
        bgcolor: "background.paper",
        color: "text.primary",
        borderInlineEnd: "1px solid",
        borderColor: "divider",
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
      }}
    >
      <Box sx={{ p: 3, borderBottom: 1, borderColor: "divider" }}>
        <Typography variant="h6" component="div">
          پلتفرم عملیات یارا
        </Typography>
      </Box>

      <Box
        component="nav"
        aria-label="ناوبری اصلی"
        sx={{ p: 2, overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 0.5 }}
      >
        {items.map((item) => {
          const active =
            item.path === `/${workspaceKey}`
              ? location.pathname === item.path
              : location.pathname.startsWith(item.path);

          return (
            <Box
              key={item.path}
              component={Link}
              to={item.path}
              aria-current={active ? "page" : undefined}
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                px: 2,
                py: 1.5,
                borderRadius: 1,
                textDecoration: "none",
                fontSize: "0.875rem",
                fontWeight: 500,
                transition: (t) =>
                  t.transitions.create(["background-color", "color"], { duration: t.transitions.duration.shorter }),
                ...(active
                  ? { bgcolor: "action.selected", color: "primary.main" }
                  : { color: "text.secondary", "&:hover": { bgcolor: "action.hover", color: "text.primary" } }),
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </Box>
          );
        })}
        {items.length === 0 && (
          <Typography variant="caption" color="text.secondary" sx={{ px: 2, py: 1.5 }}>
            {user ? "بخشی برای این فضای کاری فعال نیست." : ""}
          </Typography>
        )}
      </Box>

      <Box sx={{ p: 2, borderTop: 1, borderColor: "divider" }}>
        <Typography variant="caption" color="text.secondary">
          یارا — نسخهٔ عملیاتی
        </Typography>
      </Box>
    </Box>
  );
}
