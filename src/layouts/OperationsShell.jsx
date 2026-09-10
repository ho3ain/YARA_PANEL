import { Link, Outlet, useLocation } from "react-router-dom";
import { Breadcrumbs, Link as MuiLink, Typography } from "@mui/material";

import Sidebar from "../components/layout/Sidebar";
import Topbar from "../components/layout/Topbar";
import ErrorBoundary from "../components/layout/ErrorBoundary";

const SEGMENT_LABELS = {
  admin: "مدیریت پلتفرم",
  support: "پشتیبانی",
  pharmacy: "داروخانه",
  doctor: "پزشک",
  prescriptions: "نسخه‌ها",
  create: "ثبت نسخه",
  "refill-requests": "درخواست‌های تمدید",
  "pharmacy-profile": "پروفایل داروخانه",
  "user-profile": "پروفایل کاربر",
};

function BreadcrumbTrail({ pathname }) {
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length === 0) return null;

  const crumbs = segments.map((segment, index) => ({
    label: SEGMENT_LABELS[segment] ?? segment,
    to: "/" + segments.slice(0, index + 1).join("/"),
    isLast: index === segments.length - 1,
  }));

  return (
    <Breadcrumbs aria-label="مسیر صفحه" sx={{ mb: 2 }}>
      {crumbs.map((crumb) =>
        crumb.isLast ? (
          <Typography key={crumb.to} variant="body2" color="text.primary">
            {crumb.label}
          </Typography>
        ) : (
          <MuiLink
            key={crumb.to}
            component={Link}
            to={crumb.to}
            underline="hover"
            variant="body2"
            color="text.secondary"
          >
            {crumb.label}
          </MuiLink>
        ),
      )}
    </Breadcrumbs>
  );
}

/**
 * THE shared operations shell (OPS-023): one layout, four workspaces.
 * Workspace access is guarded in the router; the shell renders the
 * permission-aware navigation, breadcrumbs, the notification entry (real
 * unread count) and the error boundary around the routed content.
 */
export default function OperationsShell() {
  const { pathname } = useLocation();

  return (
    <div className="flex h-screen bg-gray-100">
      <a href="#main-content" className="skip-link">
        پرش به محتوای اصلی
      </a>

      <Sidebar />

      <div className="flex flex-col flex-1 overflow-hidden">
        <Topbar />

        <main className="flex-1 overflow-y-auto p-6" id="main-content" tabIndex={-1}>
          <BreadcrumbTrail pathname={pathname} />
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
