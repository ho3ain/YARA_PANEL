import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";

import LoginPage from "../pages/Login/LoginPage";
import RegisterPage from "../pages/Register/RegisterPage";
import ChangePasswordPage from "../pages/Account/ChangePasswordPage";
import ResetPasswordPage from "../pages/Account/ResetPasswordPage";

import PharmacistDashboard from "../pages/Dashboard/PharmacistDashboard";
import PrescriptionsPage from "../pages/Prescriptions/PrescriptionsPage";
import PrescriptionCreatePage from "../pages/PrescriptionCreate/PrescriptionCreatePage";
import RefillRequestsPage from "../pages/Refill/RefillRequestsPage";
import PharmacyConnectionsPage from "../pages/PharmacyConnections/PharmacyConnectionsPage";
import PharmacyProfilePage from "../pages/PharmacyProfile/PharmacyProfilePage";
import PharmacyStaffPage from "../pages/PharmacyStaff/PharmacyStaffPage";
import PrescriptionDetailsPage from "../pages/Prescriptions/PrescriptionDetailsPage";
import PrescriptionTemplatesPage from "../pages/PrescriptionTemplates/PrescriptionTemplatesPage";
import UserProfilePage from "../pages/UserProfile/UserProfilePage";

import WorkspaceLanding from "../pages/workspace/WorkspaceLanding";
import DoctorDashboardPage from "../pages/doctor/DoctorDashboardPage";
import DoctorCalendarPage from "../pages/doctor/DoctorCalendarPage";
import DoctorScheduleEditorPage from "../pages/doctor/DoctorScheduleEditorPage";
import DoctorProfilePage from "../pages/doctor/DoctorProfilePage";
import DoctorPatientsPage from "../pages/doctor/DoctorPatientsPage";
import DoctorPatientOverviewPage from "../pages/doctor/DoctorPatientOverviewPage";
import DoctorMessagesPage from "../pages/doctor/DoctorMessagesPage";
import DoctorThreadPage from "../pages/doctor/DoctorThreadPage";
import FaqPage from "../pages/support/FaqPage";
import SupportInboxPage from "../pages/support/SupportInboxPage";
import TicketDetailPage from "../pages/support/TicketDetailPage";
import AdminOverviewPage from "../pages/Admin/AdminOverviewPage";
import AdminUsersPage from "../pages/Admin/AdminUsersPage";
import AdminUserDetailPage from "../pages/Admin/AdminUserDetailPage";
import AuditCenterPage from "../pages/Admin/AuditCenterPage";
import AdminRostersPage from "../pages/Admin/AdminRostersPage";
import SupportAdminPage from "../pages/Admin/SupportAdminPage";
import AdminArticlesPage from "../pages/Admin/content/AdminArticlesPage";
import AdminNotificationsPage from "../pages/Admin/notifications/AdminNotificationsPage";
import AdminAnalyticsPage from "../pages/Admin/analytics/AdminAnalyticsPage";
import AdminArticleDetailPage from "../pages/Admin/content/AdminArticleDetailPage";
import AdminTaxonomyPage from "../pages/Admin/content/AdminTaxonomyPage";
import AdminSegmentsPage from "../pages/Admin/content/AdminSegmentsPage";
import AdminJourneysPage from "../pages/Admin/content/AdminJourneysPage";
import AdminCampaignsPage from "../pages/Admin/content/AdminCampaignsPage";
import ProviderRegisterPage from "../pages/Provider/ProviderRegisterPage";
import ProviderOnboardingPage from "../pages/Provider/ProviderOnboardingPage";
import ProviderPublicProfilePage from "../pages/Provider/ProviderPublicProfilePage";
import ProviderRolesPage from "../pages/Admin/ProviderRolesPage";
import ProviderReviewsPage from "../pages/Admin/ProviderReviewsPage";
import ProviderRequirementsPage from "../pages/Admin/ProviderRequirementsPage";
import ProviderCatalogPage from "../pages/Admin/ProviderCatalogPage";
import ClinicalInterventionsPage from "../pages/Admin/ClinicalInterventionsPage";
import ServiceEcosystemManagementPage from "../pages/Admin/ServiceEcosystemManagementPage";
import ProviderLicensureVerificationPage from "../pages/Admin/ProviderLicensureVerificationPage";
import AdminVerificationQueuePage from "../pages/Admin/AdminVerificationQueuePage";
import ConsultationLifecyclePage from "../pages/ConsultationLifecycle/ConsultationLifecyclePage";
import ConsultationOperationsPage from "../pages/ConsultationOperations/ConsultationOperationsPage";
import IntakeGovernancePage from "../pages/Admin/IntakeGovernancePage";
import DataSharingAuditPage from "../pages/Admin/DataSharingAuditPage";
import ClinicalIntakeReviewPage from "../pages/Provider/ClinicalIntakeReviewPage";
import SafetyGovernancePage from "../pages/Admin/SafetyGovernancePage";
import MatchingOperationsPage from "../pages/Admin/MatchingOperationsPage";
import BookingOperationsPage from "../pages/Admin/BookingOperationsPage";
import BookingFinancePage from "../pages/Admin/BookingFinancePage";
import SchedulingPage from "../pages/Admin/SchedulingPage";
import BookingPolicyPage from "../pages/Admin/BookingPolicyPage";
import Phase5ConsultationOperationsPage from "../pages/Admin/Phase5ConsultationOperationsPage";
import ClinicalRecordsPage from "../pages/Admin/ClinicalRecordsPage";
import ReferralsPage from "../pages/Admin/ReferralsPage";
import FollowUpsPage from "../pages/Admin/FollowUpsPage";
import ConsultationAuditPage from "../pages/Admin/ConsultationAuditPage";
import CommunityApplicationsPage from "../pages/Admin/CommunityApplicationsPage";
import CommunityManagementPage from "../pages/Admin/CommunityManagementPage";
import CommunityFeedGovernancePage from "../pages/Admin/CommunityFeedGovernancePage";
import CommunityReportsPage from "../pages/Admin/CommunityReportsPage";
import CommunityModerationAuditPage from "../pages/Admin/CommunityModerationAuditPage";
import CommunityTopicManagementPage from "../pages/Admin/CommunityTopicManagementPage";
import CommunitySponsoredCampaignsPage from "../pages/Admin/CommunitySponsoredCampaignsPage";
import CommunityExploreShelvesPage from "../pages/Admin/CommunityExploreShelvesPage";
import AdminRecommendationsPage from "../pages/Admin/recommendations/AdminRecommendationsPage";
import ProviderMatchingWorkspacePage from "../pages/Provider/ProviderMatchingWorkspacePage";

import ForbiddenPage from "../pages/Errors/ForbiddenPage";
import NotFoundPage from "../pages/Errors/NotFoundPage";

import OperationsShell from "../layouts/OperationsShell";
import HelpPage from "../pages/Help/HelpPage";
import { RequireAuth, RequireRole, RequirePermission } from "./guards";
import { WORKSPACES, defaultWorkspacePath } from "../auth/access";
import { useAuth } from "../context/AuthContext";

/** Extracts :userId from the route for the detail page (OPS-032). */
function AdminUserDetailRoute() {
  const { userId } = useParams();
  return <AdminUserDetailPage userId={userId} />;
}

/**
 * Phase-2: `<Navigate to="/pharmacy/prescriptions/:id">` does NOT interpolate
 * the path param — it navigated to the literal string ":id" and the detail
 * page fetched that as an id. Read the real param instead.
 */
function PrescriptionDetailRedirect() {
  const { id } = useParams();
  return <Navigate to={`/pharmacy/prescriptions/${id}`} replace />;
}

const WORKSPACE_BY_KEY = Object.fromEntries(WORKSPACES.map((w) => [w.key, w]));

/** Sends an authenticated user to their default workspace (role-derived). */
function HomeRedirect() {
  const { user, loading } = useAuth();

  if (loading) return null;
  const target = defaultWorkspacePath(user?.role) ?? "/403";
  return <Navigate to={target} replace />;
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/register/provider" element={<ProviderRegisterPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* The ONE authenticated shell with four guarded workspaces */}
        <Route element={<RequireAuth><OperationsShell /></RequireAuth>}>
          <Route path="/help" element={<HelpPage />} />
          <Route path="/account/password" element={<ChangePasswordPage />} />
          <Route path="/" element={<HomeRedirect />} />

          <Route
            path="/admin"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["admin.overview.read"]}>
                  <AdminOverviewPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/users"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["users.read"]}>
                  <AdminUsersPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          {/* OPS-090 — admin article workspace. There are NO `content.*`
              permission rows in the backend seed: the content admin surface is
              guarded SERVER-side by @Roles(ADMIN) on the whole controller, so
              the panel gates navigation by role only (never as authorization);
              a server 403 is rendered truthfully by the page itself. */}
          <Route
            path="/admin/content"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <AdminArticlesPage />
              </RequireRole>
            }
          />
          <Route
            path="/admin/content/new"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <AdminArticleDetailPage />
              </RequireRole>
            }
          />
          <Route
            path="/admin/notifications"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <AdminNotificationsPage />
              </RequireRole>
            }
          />

          {/* OPS-102 — operations analytics. Same permission as the overview
              (admin.overview.read — the seeded grant); the server is the
              authority, this gate is navigation UX only. */}
          <Route
            path="/admin/analytics"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["admin.overview.read"]}>
                  <AdminAnalyticsPage />
                </RequirePermission>
              </RequireRole>
            }
          />
          <Route
            path="/admin/content/segments"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <AdminSegmentsPage />
              </RequireRole>
            }
          />
          <Route
            path="/admin/content/journeys"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <AdminJourneysPage />
              </RequireRole>
            }
          />
          <Route
            path="/admin/content/campaigns"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <AdminCampaignsPage />
              </RequireRole>
            }
          />
          <Route
            path="/admin/content/taxonomy"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <AdminTaxonomyPage />
              </RequireRole>
            }
          />
          <Route
            path="/admin/content/articles/:id"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <AdminArticleDetailPage />
              </RequireRole>
            }
          />
          <Route
            path="/admin/recommendations"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <AdminRecommendationsPage />
              </RequireRole>
            }
          />

          <Route
            path="/admin/audit"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["audit.read"]}>
                  <AuditCenterPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/organizations"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["orgs.read"]}>
                  <AdminRostersPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          {/* OPS-054 — Admin support management (canonical tables only). */}
          <Route
            path="/admin/support"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["support.category.manage"]}>
                  <SupportAdminPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route path="/doctor/provider-onboarding" element={<RequireRole roles={["doctor"]}><ProviderOnboardingPage /></RequireRole>} />
          <Route path="/doctor/public-profile" element={<RequireRole roles={["doctor"]}><RequirePermission codes={["provider.public_profile.manage"]}><ProviderPublicProfilePage /></RequirePermission></RequireRole>} />
          <Route path="/pharmacy/provider-onboarding" element={<RequireRole roles={["pharmacist"]}><ProviderOnboardingPage /></RequireRole>} />
          <Route path="/pharmacy/public-profile" element={<RequireRole roles={["pharmacist"]}><RequirePermission codes={["provider.public_profile.manage"]}><ProviderPublicProfilePage /></RequirePermission></RequireRole>} />
          <Route path="/admin/provider-roles" element={<RequireRole roles={["super_admin"]}><RequirePermission codes={["provider.delegation.manage"]}><ProviderRolesPage /></RequirePermission></RequireRole>} />
          <Route path="/admin/provider-requirements" element={<RequireRole roles={["admin", "super_admin", "support"]}><RequirePermission codes={["provider.catalog.manage"]}><ProviderRequirementsPage /></RequirePermission></RequireRole>} />
          <Route path="/admin/provider-catalog" element={<RequireRole roles={["admin", "super_admin", "support"]}><RequirePermission codes={["provider.catalog.manage"]}><ProviderCatalogPage /></RequirePermission></RequireRole>} />
          <Route path="/admin/clinical-interventions" element={<RequireRole roles={["admin", "super_admin"]}><RequirePermission codes={["service.catalog.manage"]}><ClinicalInterventionsPage /></RequirePermission></RequireRole>} />
          <Route path="/admin/service-ecosystem" element={<RequireRole roles={["admin", "super_admin"]}><RequirePermission codes={["service.catalog.manage"]}><ServiceEcosystemManagementPage /></RequirePermission></RequireRole>} />
          <Route path="/admin/provider-licensure" element={<RequireRole roles={["admin", "super_admin"]}><RequirePermission codes={["provider.catalog.manage"]}><ProviderLicensureVerificationPage /></RequirePermission></RequireRole>} />
          <Route
            path="/admin/intake-governance"
            element={
              <RequireRole roles={["admin", "super_admin"]}>
                <RequirePermission codes={["intake.topic.manage"]}>
                  <IntakeGovernancePage />
                </RequirePermission>
              </RequireRole>
            }
          />
          <Route
            path="/admin/data-sharing-audit"
            element={
              <RequireRole roles={["admin", "super_admin"]}>
                <RequirePermission codes={["data_sharing.governance.read"]}>
                  <DataSharingAuditPage />
                </RequirePermission>
              </RequireRole>
            }
          />
          <Route
            path="/admin/provider-reviews"
            element={
              <RequireRole roles={["admin","super_admin","support"]}>
                <RequirePermission codes={["provider.review.read"]}>
                  <ProviderReviewsPage />
                </RequirePermission>
              </RequireRole>
            }
          />
          <Route
            path="/admin/verifications"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["org.verify"]}>
                  <AdminVerificationQueuePage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/users/:userId"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["users.read"]}>
                  <AdminUserDetailRoute />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/consultation-lifecycle"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["consultation.commerce.manage"]}>
                  <ConsultationLifecyclePage mode="admin" />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/operations"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["consultation.commerce.manage"]}>
                  <ConsultationOperationsPage />
                </RequirePermission>
              </RequireRole>
            }
          />
          <Route
            path="/admin/safety-governance"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["safety.governance.read"]}>
                  <SafetyGovernancePage />
                </RequirePermission>
              </RequireRole>
            }
          />
          <Route
            path="/admin/matching-operations"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["matching.operations.read"]}>
                  <MatchingOperationsPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/booking-operations"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["booking.operations.read"]}>
                  <BookingOperationsPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/booking-finance"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["booking.operations.read"]}>
                  <BookingFinancePage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/calendar"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["booking.operations.read"]}>
                  <DoctorCalendarPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/doctor-schedule"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["booking.operations.read"]}>
                  <DoctorScheduleEditorPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/scheduling"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["booking.operations.read"]}>
                  <SchedulingPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/booking-policies"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["booking.operations.read"]}>
                  <BookingPolicyPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/consultation-operations"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["consultation.read"]}>
                  <Phase5ConsultationOperationsPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/clinical-records"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["clinical.read"]}>
                  <ClinicalRecordsPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/referrals"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["consultation.read"]}>
                  <ReferralsPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/follow-ups"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["consultation.read"]}>
                  <FollowUpsPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/consultation-audit"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["consultation.read"]}>
                  <ConsultationAuditPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/community-applications"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["community.admin"]}>
                  <CommunityApplicationsPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/community-management"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["community.admin"]}>
                  <CommunityManagementPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/community-feed"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["community.admin"]}>
                  <CommunityFeedGovernancePage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/community-topics"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["community.topics.read", "community.admin"]}>
                  <CommunityTopicManagementPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/community-campaigns"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["community.campaigns.manage", "community.admin"]}>
                  <CommunitySponsoredCampaignsPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/community-shelves"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["community.shelves.manage", "community.admin"]}>
                  <CommunityExploreShelvesPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/community-reports"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["community.moderate", "community.admin"]}>
                  <CommunityReportsPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/admin/community-moderation-audit"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.admin.roles}>
                <RequirePermission codes={["community.admin"]}>
                  <CommunityModerationAuditPage />
                </RequirePermission>
              </RequireRole>
            }
          />

          <Route
            path="/support"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.support.roles}>
                <WorkspaceLanding workspaceLabel={WORKSPACE_BY_KEY.support} />
              </RequireRole>
            }
          />

          {/* OPS-051 — the Support Inbox on the OPS-043 list contract. */}
          <Route
            path="/support/tickets"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.support.roles}>
                <SupportInboxPage />
              </RequireRole>
            }
          />

          {/* OPS-052 — the ticket detail workspace on the canonical route. */}
          <Route
            path="/support/tickets/:ticketId"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.support.roles}>
                <TicketDetailPage />
              </RequireRole>
            }
          />

          {/* OPS-050 — FAQ/canned responses from the CONTENT platform. */}
          <Route
            path="/support/faq"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.support.roles}>
                <FaqPage />
              </RequireRole>
            }
          />

          <Route
            path="/doctor"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.doctor.roles}>
                <DoctorDashboardPage />
              </RequireRole>
            }
          />
          <Route
            path="/doctor/calendar"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.doctor.roles}>
                <DoctorCalendarPage />
              </RequireRole>
            }
          />
          <Route
            path="/doctor/schedule"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.doctor.roles}>
                <DoctorScheduleEditorPage />
              </RequireRole>
            }
          />
          <Route
            path="/doctor/messages/:conversationId"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.doctor.roles}>
                <RequirePermission
                  workspaceKey="doctor"
                  codes={["doctor.conversation.read"]}
                >
                  <DoctorThreadPage />
                </RequirePermission>
              </RequireRole>
            }
          />
          <Route
            path="/doctor/messages"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.doctor.roles}>
                <RequirePermission
                  workspaceKey="doctor"
                  codes={["doctor.conversation.read"]}
                >
                  <DoctorMessagesPage />
                </RequirePermission>
              </RequireRole>
            }
          />
          <Route
            path="/doctor/patients/:id"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.doctor.roles}>
                <RequirePermission
                  workspaceKey="doctor"
                  codes={["doctor.patients.view"]}
                >
                  <DoctorPatientOverviewPage />
                </RequirePermission>
              </RequireRole>
            }
          />
          <Route
            path="/doctor/patients"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.doctor.roles}>
                <RequirePermission
                  workspaceKey="doctor"
                  codes={["doctor.patients.view"]}
                >
                  <DoctorPatientsPage />
                </RequirePermission>
              </RequireRole>
            }
          />
          <Route
            path="/doctor/profile"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.doctor.roles}>
                <DoctorProfilePage />
              </RequireRole>
            }
          />
          <Route
            path="/doctor/clinical-review"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.doctor.roles}>
                <RequirePermission codes={["intake.clinical.review"]}>
                  <ClinicalIntakeReviewPage />
                </RequirePermission>
              </RequireRole>
            }
          />
          <Route
            path="/doctor/matching-workspace"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.doctor.roles}>
                <RequirePermission codes={["provider.matching.work"]}>
                  <ProviderMatchingWorkspacePage />
                </RequirePermission>
              </RequireRole>
            }
          />


          {/* Pharmacy workspace — the workspace with real Phase-2 features */}
          <Route
            path="/pharmacy"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.pharmacy.roles}>
                <PharmacistDashboard />
              </RequireRole>
            }
          />
          <Route
            path="/pharmacy/prescriptions"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.pharmacy.roles}>
                <PrescriptionsPage />
              </RequireRole>
            }
          />
          <Route
            path="/pharmacy/prescriptions/create"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.pharmacy.roles}>
                <PrescriptionCreatePage />
              </RequireRole>
            }
          />
          <Route
            path="/pharmacy/prescription-templates"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.pharmacy.roles}>
                <PrescriptionTemplatesPage />
              </RequireRole>
            }
          />
          <Route
            path="/pharmacy/prescriptions/:id"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.pharmacy.roles}>
                <PrescriptionDetailsPage />
              </RequireRole>
            }
          />
          <Route
            path="/pharmacy/refill-requests"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.pharmacy.roles}>
                <RefillRequestsPage />
              </RequireRole>
            }
          />
          <Route
            path="/pharmacy/connections"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.pharmacy.roles}>
                <PharmacyConnectionsPage />
              </RequireRole>
            }
          />
          <Route
            path="/pharmacy/pharmacy-profile"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.pharmacy.roles}>
                <PharmacyProfilePage />
              </RequireRole>
            }
          />
          <Route
            path="/pharmacy/staff"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.pharmacy.roles}>
                <PharmacyStaffPage />
              </RequireRole>
            }
          />
          <Route
            path="/pharmacy/user-profile"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.pharmacy.roles}>
                <UserProfilePage />
              </RequireRole>
            }
          />

          <Route
            path="/pharmacy/consultation-lifecycle"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.pharmacy.roles}>
                <ConsultationLifecyclePage mode="pharmacy" />
              </RequireRole>
            }
          />
          <Route
            path="/pharmacy/clinical-review"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.pharmacy.roles}>
                <RequirePermission codes={["intake.clinical.review"]}>
                  <ClinicalIntakeReviewPage />
                </RequirePermission>
              </RequireRole>
            }
          />
          <Route
            path="/pharmacy/matching-workspace"
            element={
              <RequireRole roles={WORKSPACE_BY_KEY.pharmacy.roles}>
                <RequirePermission codes={["provider.matching.work"]}>
                  <ProviderMatchingWorkspacePage />
                </RequirePermission>
              </RequireRole>
            }
          />

          {/* Legacy pre-OPS-023 paths — redirect into the pharmacy workspace */}
          <Route path="dashboard" element={<Navigate to="/pharmacy" replace />} />
          <Route path="prescriptions" element={<Navigate to="/pharmacy/prescriptions" replace />} />
          <Route path="prescriptions/create" element={<Navigate to="/pharmacy/prescriptions/create" replace />} />
          {/* Phase-2 fix: <Navigate> cannot interpolate path params — the old
              literal ":id" target navigated to /pharmacy/prescriptions/:id and
              the detail page fetched the string ":id". The redirect now reads
              the real param. */}
          <Route path="prescriptions/:id" element={<PrescriptionDetailRedirect />} />
          <Route path="refill-requests" element={<Navigate to="/pharmacy/refill-requests" replace />} />
          <Route path="pharmacy-profile" element={<Navigate to="/pharmacy/pharmacy-profile" replace />} />
          <Route path="user-profile" element={<Navigate to="/pharmacy/user-profile" replace />} />

          <Route path="/403" element={<ForbiddenPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
