import { Link, Outlet, useLocation } from "react-router-dom";
import { Box, Breadcrumbs, Link as MuiLink, Typography } from "@mui/material";

import Sidebar from "../components/layout/Sidebar";
import Topbar from "../components/layout/Topbar";
import ErrorBoundary from "../components/layout/ErrorBoundary";

/**
 * Persian label for every STATIC segment of the real route tree. Exported so
 * src/__repoChecks__/importsAndRoutes.test.js can prove the router never grows a
 * route whose breadcrumb would fall back to a raw English path fragment.
 *
 * Before this, only 9 segments were mapped and everything else rendered the raw
 * URL fragment: /admin/analytics showed "analytics", /admin/notifications showed
 * "notifications", /admin/users/<uuid> showed the bare UUID — inside an
 * otherwise Persian-first RTL panel.
 */
export const SEGMENT_LABELS = {
  admin: "مدیریت پلتفرم",
  support: "پشتیبانی",
  pharmacy: "داروخانه",
  doctor: "پزشک",
  prescriptions: "نسخه‌ها",
  create: "ثبت نسخه",
  "prescription-templates": "قالب‌های نسخه",
  // Inherited from main: /account/password and /reset-password shipped without
  // breadcrumb labels, which broke the Persian-label route invariant.
  account: "حساب کاربری",
  password: "تغییر گذرواژه",
  "reset-password": "بازیابی گذرواژه",
  "refill-requests": "درخواست‌های تمدید",
  connections: "بیماران متصل",
  "pharmacy-profile": "پروفایل داروخانه",
  "user-profile": "پروفایل کاربر",
  users: "کاربران",
  content: "محتوا",
  articles: "مقاله‌ها",
  new: "مقالهٔ جدید",
  notifications: "اعلان‌ها",
  analytics: "تحلیل عملیات",
  segments: "سگمنت‌ها",
  journeys: "سفرهای سلامت",
  campaigns: "کمپین‌ها",
  taxonomy: "تاکسونومی",
  audit: "حسابرسی",
  organizations: "سازمان‌ها",
  verifications: "صف تأیید",
  register: "ثبتنام",
  provider: "حرفهای",
  "provider-onboarding": "تکمیل پرونده حرفهای",
  "public-profile": "نمایه عمومی حرفهای",
  "provider-roles": "نقش‌های بازبینی حرفه‌ای",
  "provider-requirements": "الزامات خدمات حرفه‌ای",
  "provider-catalog": "کاتالوگ تخصص و صلاحیت",
  "provider-reviews": "پرونده‌های حرفه‌ای",
  "intake-governance": "حاکمیت شرح‌حال و فرم‌ساز",
  "data-sharing-audit": "ممیزی اشتراک داده",
  "clinical-review": "بازبینی بالینی شرح‌حال",
  "clinical-interventions": "کاتالوگ اقدامات بالینی",
  "service-ecosystem": "اکوسیستم خدمات",
  "provider-licensure": "ممیزی پروانه و صلاحیت‌ها",
  "safety-governance": "حاکمیت موتور ایمنی",
  "matching-operations": "عملیات تطبیق بالینی",
  "booking-operations": "عملیات رزرو",
  "booking-finance": "امور مالی رزرو",
  scheduling: "زمان‌بندی و ظرفیت",
  calendar: "تقویم و نوبت‌ها",
  schedule: "برنامه کاری و ظرفیت",
  "doctor-schedule": "برنامه کاری پزشک",
  "booking-policies": "سیاست‌های رزرو",
  "matching-workspace": "میزکار تطبیق و نوبت‌دهی",
  tickets: "تیکت‌ها",
  faq: "پرسش‌های متداول",
  patients: "بیماران",
  messages: "گفتگوها",
  profile: "پروفایل",
  staff: "کارکنان",
  help: "راهنما",
  dashboard: "داشبورد",
  403: "دسترسی مجاز نیست",
  "consultation-lifecycle": "چرخه مشاوره",
  operations: "مرکز عملیات",
  queue: "صف",
  "end-requests": "درخواستهای پایان",
  appeals: "اعتراضها",
  surveys: "نظرسنجیها",
  reports: "گزارشها",
  financial: "گزارش مالی",
  settlements: "تسویهها",
  policy: "سیاست",
  "consultation-operations": "عملیات مشاوره",
  "clinical-records": "پرونده‌های بالینی",
  referrals: "ارجاعات بالینی",
  "follow-ups": "پیگیری‌های بالینی",
  "consultation-audit": "حسابرسی مشاوره",
  "community-applications": "درخواست‌های ایجاد جامعه",
  "community-topics": "موضوعات جامعه",
  "community-campaigns": "کمپین‌های جامعه",
  "community-shelves": "قفسه‌های کشف",
  "community-management": "مدیریت جامعه‌ها",
  "community-feed": "مدیریت فید جامعه",
  "community-reports": "گزارش‌ها و تخلفات جامعه",
  "community-moderation-audit": "حسابرسی و اعتراضات نظارت",
  recommendations: "پیشنهادهای هوشمند",
};

/**
 * Path-level overrides for the two cases where the same word means different
 * things at different depths: `/support` is the support WORKSPACE while
 * `/admin/support` is the admin's support-administration page (the sidebar calls
 * it «مدیریت پشتیبانی»), and `/admin/content` is the content workspace whose
 * landing list is the articles list.
 */
export const PATH_LABELS = {
  "/admin/support": "مدیریت پشتیبانی",
};

/**
 * Identifier segments (a UUID, a numeric id, a long slug) carry no meaning for
 * orientation, so the trail names them «جزئیات» instead of echoing the raw id.
 * The page itself still shows the entity's real identity.
 */
const ID_SEGMENT = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function isIdSegment(segment) {
  return ID_SEGMENT.test(segment) || /^\d+$/.test(segment) || /^[0-9a-f]{24,}$/i.test(segment);
}

function BreadcrumbTrail({ pathname }) {
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length === 0) return null;

  const crumbs = segments.map((segment, index) => {
    const to = "/" + segments.slice(0, index + 1).join("/");
    return {
      // deepest match wins: a path override, then the segment's own label, then
      // «جزئیات» for an id, and only then the raw fragment.
      label: PATH_LABELS[to] ?? SEGMENT_LABELS[segment] ?? (isIdSegment(segment) ? "جزئیات" : segment),
      to,
      isLast: index === segments.length - 1,
    };
  });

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
    <Box sx={{ display: "flex", height: "100vh", bgcolor: "background.default", color: "text.primary" }}>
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
    </Box>
  );
}
