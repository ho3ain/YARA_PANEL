const fs = require("fs");
const path = require("path");

const { ENDPOINTS } = require("../api/endpoints");

const repoRoot = path.resolve(__dirname, "../..");
const router = fs.readFileSync(path.join(repoRoot, "src/router/index.jsx"), "utf8");
const calendarSource = fs.readFileSync(
  path.join(repoRoot, "src/pages/doctor/DoctorCalendarPage.jsx"),
  "utf8",
);
const scheduleSource = fs.readFileSync(
  path.join(repoRoot, "src/pages/doctor/DoctorScheduleEditorPage.jsx"),
  "utf8",
);

function routeBlock(route) {
  const marker = `path="${route}"`;
  const start = router.indexOf(marker);
  expect(start).toBeGreaterThanOrEqual(0);
  const next = router.indexOf("<Route", start + marker.length);
  return router.slice(start, next === -1 ? router.length : next);
}

describe("doctor route/API/test matrix", () => {
  const routes = [
    ["/doctor", "DoctorDashboardPage", null, "pages/doctor/DoctorDashboardPage.test.jsx"],
    ["/doctor/calendar", "DoctorCalendarPage", null, "pages/doctor/DoctorCalendarPage.test.jsx"],
    ["/doctor/schedule", "DoctorScheduleEditorPage", null, "pages/doctor/DoctorScheduleEditorPage.test.jsx"],
    ["/doctor/messages", "DoctorMessagesPage", "doctor.conversation.read", "pages/doctor/DoctorMessagesPage.test.jsx"],
    ["/doctor/messages/:conversationId", "DoctorThreadPage", "doctor.conversation.read", "pages/doctor/DoctorThreadPage.test.jsx"],
    ["/doctor/patients", "DoctorPatientsPage", "doctor.patients.view", "pages/doctor/DoctorPatientsPage.test.jsx"],
    ["/doctor/patients/:id", "DoctorPatientOverviewPage", "doctor.patients.view", "pages/doctor/DoctorPatientOverviewPage.test.jsx"],
    ["/doctor/profile", "DoctorProfilePage", null, "pages/doctor/DoctorProfilePage.test.jsx"],
    ["/doctor/provider-onboarding", "ProviderOnboardingPage", null, "pages/Provider/ProviderOnboardingPage.test.jsx"],
    ["/doctor/public-profile", "ProviderPublicProfilePage", "provider.public_profile.manage", "pages/Provider/ProviderPublicProfilePage.test.jsx"],
    ["/doctor/clinical-review", "ClinicalIntakeReviewPage", "intake.clinical.review", "pages/Provider/ClinicalIntakeReviewPage.test.jsx"],
    ["/doctor/matching-workspace", "ProviderMatchingWorkspacePage", "provider.matching.work", "pages/Provider/ProviderMatchingWorkspacePage.test.jsx"],
  ];

  it.each(routes)("%s has a guarded route, the intended component and a test", (route, component, permission, testFile) => {
    const block = routeBlock(route);
    expect(block).toContain("<RequireRole");
    expect(block).toContain(`<${component}`);
    expect(block).not.toContain("permission=");
    if (permission) expect(block).toContain(`codes={["${permission}"]`);
    expect(fs.existsSync(path.join(repoRoot, "src", testFile))).toBe(true);
  });

  it("keeps every doctor API call in the declared registry", () => {
    expect(ENDPOINTS.doctorProfile.me).toMatchObject({ method: "GET", path: "/doctor/profile/me" });
    expect(ENDPOINTS.doctorProfile.updateMe).toMatchObject({ method: "PATCH", path: "/doctor/profile/me" });
    expect(ENDPOINTS.doctorPatients.list).toMatchObject({ method: "GET", path: "/doctor/patients" });
    expect(ENDPOINTS.doctorPatients.overview).toMatchObject({
      method: "GET",
      path: "/doctor/patients/{patientId}/overview",
    });
    expect(ENDPOINTS.support.doctorThreads).toMatchObject({
      method: "POST",
      path: "/support/tickets/doctor-threads",
    });
    expect(ENDPOINTS.support.ticketMessages).toBeDefined();
    expect(ENDPOINTS.support.ticketMessageCreate).toBeDefined();

    const bookingCalls = {
      cancelBooking: "cancelBooking",
      confirmBooking: "confirmBooking",
      createDirectBooking: "directBooking",
      createDiscountRule: "createDiscountRule",
      delegateStaff: "delegateStaff",
      deleteDiscountRule: "deleteDiscountRule",
      generateSlots: "generateSlots",
      getProviderAnalytics: "providerAnalytics",
      getProviderServices: "providerServices",
      getWeeklySchedule: "weeklySchedule",
      listAccessibleProviders: "accessibleProviders",
      listAvailability: "providerAvailability",
      listDelegatedStaff: "listDelegatedStaff",
      listDiscountRules: "listDiscountRules",
      listOpsBookings: "opsBookings",
      listProviderLocations: "providerLocations",
      listProviderMine: "providerBookings",
      listProviderWaitlist: "providerWaitlist",
      previewConflicts: "previewConflicts",
      recordAttendance: "recordAttendance",
      rescheduleBooking: "rescheduleBooking",
      setDailyOverride: "dailyOverride",
      toggleDiscountRule: "toggleDiscountRule",
      updateWeeklySchedule: "updateWeeklySchedule",
    };
    for (const [method, endpoint] of Object.entries(bookingCalls)) {
      expect(ENDPOINTS.booking[endpoint]).toBeDefined();
      expect(calendarSource + scheduleSource).toContain(`bookingApi.${method}`);
    }
  });
});
