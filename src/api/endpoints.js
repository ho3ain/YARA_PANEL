/**
 * The endpoint registry (OPS-022): every backend path the panel consumes is
 * declared HERE exactly once, with its HTTP method.
 *
 * The contract test (src/api/__tests__/apiContract.test.js) reads this
 * registry and verifies each declaration against the committed OpenAPI
 * snapshot (openapi/openapi-v1.yaml) — wrong method, wrong path or an
 * undeclared endpoint fails the suite. The snapshot is refreshed from the
 * backend repo (`openapi/openapi-v1.yaml`, the same file `openapi:check`
 * gates) whenever the contract changes.
 *
 * Types are documented as JSDoc in src/api/types.js, mirrored from the spec
 * (decision: no code generator is wired into this CRA/JS repo — see report).
 */
export const ENDPOINTS = {
  providerCatalog: {
    list: {method: "GET", path: "/admin/provider-catalog"},
    detail: {method: "GET", path: "/admin/provider-catalog/{id}"},
    create: {method: "POST", path: "/admin/provider-catalog"},
    update: {method: "PATCH", path: "/admin/provider-catalog/{id}"},
  },
  providerRegistration: {
    initialize: { method: "POST", path: "/provider-registration/me" },
    me: { method: "GET", path: "/provider-registration/me" },
    save: { method: "PATCH", path: "/provider-registration/me" },
    submit: { method: "POST", path: "/provider-registration/me/submit" },
    upload: { method: "POST", path: "/provider-registration/me/documents/{dimension}" },
    activeCatalog: { method: "GET", path: "/provider/catalog/active" },
  },
  providerPublicProfile: {
    me: { method: "GET", path: "/provider/public-profile/me" },
    save: { method: "PATCH", path: "/provider/public-profile/me" },
    publicDetail: { method: "GET", path: "/public/providers/{id}" },
  },
  providerAdministration: {
    roles: { method: "GET", path: "/admin/provider-roles" },
    role: { method: "GET", path: "/admin/provider-roles/{id}" },
    createRole: { method: "POST", path: "/admin/provider-roles" },
    updateRole: { method: "PATCH", path: "/admin/provider-roles/{id}" },
    assign: { method: "POST", path: "/admin/provider-roles/{id}/memberships" },
    activity: { method: "GET", path: "/admin/provider-activity/{id}" },
    changeActivity: { method: "PATCH", path: "/admin/provider-activity/{id}" },
  },
  providerServices: {
    requirements: { method: "GET", path: "/admin/provider-services/requirements" },
    requirement: { method: "GET", path: "/admin/provider-services/requirements/{id}" },
    createRequirement: { method: "POST", path: "/admin/provider-services/requirements" },
    updateRequirement: { method: "PATCH", path: "/admin/provider-services/requirements/{id}" },
    authorizations: { method: "GET", path: "/admin/provider-services/authorizations/{id}" },
    saveAuthorization: { method: "POST", path: "/admin/provider-services/authorizations/{id}" },
    serviceTypes: { method: "GET", path: "/pharmacist-services/admin/service-types" },
  },
  providerReview: {
    policies: { method: "GET", path: "/admin/provider-reviews/policies" },
    recordPolicies: { method: "POST", path: "/admin/provider-reviews/policies" },
    validity: { method: "PATCH", path: "/admin/provider-reviews/claims/{id}/validity" },
    queue: { method: "GET", path: "/admin/provider-reviews" },
    detail: { method: "GET", path: "/admin/provider-reviews/{id}" },
    decide: { method: "POST", path: "/admin/provider-reviews/{id}/decisions" },
    document: { method: "GET", path: "/admin/provider-reviews/documents/{id}" },
  },
  auth: {
    // The Panel has its own audience-checked auth flow. Keep the original
    // routes declared for the mobile contract and for backwards compatibility,
    // but authApi/client below consume only the Panel routes.
    login: { method: "POST", path: "/auth/login" },
    refresh: { method: "POST", path: "/auth/refresh" },
    me: { method: "GET", path: "/auth/me" },
    panelLogin: { method: "POST", path: "/auth/panel/login" },
    panelRefresh: { method: "POST", path: "/auth/panel/refresh" },
    panelMe: { method: "GET", path: "/auth/panel/me" },
    logout: { method: "POST", path: "/auth/logout" },
    passwordChange: { method: "POST", path: "/auth/password/change" },
    passwordReset: { method: "POST", path: "/auth/password/reset" },
    registerPharmacist: { method: "POST", path: "/auth/register/pharmacist" },
    registerPatient: { method: "POST", path: "/auth/register/patient" },
    registerProvider: { method: "POST", path: "/auth/register/provider" },
  },

  pharmacyStaff: {
    roster: { method: "GET", path: "/pharmacy/staff" },
    invite: { method: "POST", path: "/pharmacy/staff/invite" },
    revokeInvite: { method: "POST", path: "/pharmacy/staff/invites/{inviteId}/revoke" },
    acceptInvite: { method: "POST", path: "/pharmacy/staff/invites/accept" },
    setStatus: { method: "PATCH", path: "/pharmacy/staff/{memberId}/status" },
    remove: { method: "DELETE", path: "/pharmacy/staff/{memberId}" },
  },

  prescriptions: {
    pharmacistSearch: {
      method: "GET",
      path: "/pharmacist/prescriptions/search",
    },
    pharmacistCreate: { method: "POST", path: "/pharmacist/prescriptions" },
    // Phase-2: creator-scoped detail (404 for anything not this pharmacist's).
    pharmacistDetail: { method: "GET", path: "/pharmacist/prescriptions/{id}" },
    refillDetect: { method: "POST", path: "/pharmacist/refills/detect" },
    refillList: { method: "GET", path: "/pharmacist/refills" },
    refillApprove: { method: "POST", path: "/pharmacist/refills/{id}/approve" },
    refillReject: { method: "POST", path: "/pharmacist/refills/{id}/reject" },
    refillFulfill: { method: "POST", path: "/pharmacist/refills/{id}/fulfill" },
    patientList: { method: "GET", path: "/patient/prescriptions/my" },
    patientDetail: { method: "GET", path: "/patient/prescriptions/{id}" },
    patientAccept: { method: "POST", path: "/patient/prescriptions/{id}/accept" },
  },

  /**
   * QUICK PRESCRIPTION — pharmacist-owned productivity storage (templates +
   * favorite medications). Everything here is scoped to the acting pharmacist
   * by the server; the panel never widens that scope and never treats a
   * template as clinical guidance (it is a copy-source for a new draft).
   */
  prescriptionTemplates: {
    list: { method: "GET", path: "/pharmacist/prescription-templates" },
    create: { method: "POST", path: "/pharmacist/prescription-templates" },
    update: {
      method: "PATCH",
      path: "/pharmacist/prescription-templates/{templateId}",
    },
    duplicate: {
      method: "POST",
      path: "/pharmacist/prescription-templates/{templateId}/duplicate",
    },
    archive: {
      method: "POST",
      path: "/pharmacist/prescription-templates/{templateId}/archive",
    },
    setFavorite: {
      method: "POST",
      path: "/pharmacist/prescription-templates/{templateId}/favorite",
    },
    markUsed: {
      method: "POST",
      path: "/pharmacist/prescription-templates/{templateId}/use",
    },
  },

  favoriteMedications: {
    list: { method: "GET", path: "/pharmacist/favorite-medications" },
    add: { method: "POST", path: "/pharmacist/favorite-medications" },
    remove: {
      method: "DELETE",
      path: "/pharmacist/favorite-medications/{medicationId}",
    },
  },

  pharmacy: {
    dashboard: { method: "GET", path: "/pharmacy/dashboard" },
    connections: { method: "GET", path: "/pharmacy/connections" },
    // Phase-2: connection-gated interaction pre-check (Create Prescription).
    interactionCheck: {
      method: "GET",
      path: "/pharmacy/medication-interactions",
    },
    // PHR Phase-3 — the SERVER-DERIVED current pharmacy (membership/ownership
    // resolved on the backend). The open search list GET /pharmacy must never
    // be used as an identity source by panel pages.
    me: { method: "GET", path: "/pharmacy/me" },
    list: { method: "GET", path: "/pharmacy" },
    create: { method: "POST", path: "/pharmacy" },
    update: { method: "PATCH", path: "/pharmacy/{pharmacy_id}" },
    createBranch: { method: "POST", path: "/pharmacy/branch" },
    listBranches: { method: "GET", path: "/pharmacy/branch/by-pharmacy/{pharmacy_id}" },
  },

  /**
   * The ONE shared patient↔pharmacy connection contract (Pharmacy Phase-1).
   * The panel only VALIDATES a patient-generated code and ACCEPTS/REJECTS the
   * request — creation of codes stays in the Patient App on these same
   * endpoints (no parallel system). Lookup is rate-limited server-side
   * (5/min) — the UI must surface 429 honestly, never auto-retry.
   */
  connections: {
    lookup: { method: "GET", path: "/connection-requests/lookup" },
    accept: { method: "POST", path: "/connection-requests/{id}/accept" },
    reject: { method: "POST", path: "/connection-requests/{id}/reject" },
  },

  doctorPatients: {
    list: { method: "GET", path: "/doctor/patients" },
    overview: { method: "GET", path: "/doctor/patients/{patientId}/overview" },
  },

  doctorProfile: {
    me: { method: "GET", path: "/doctor/profile/me" },
    updateMe: { method: "PATCH", path: "/doctor/profile/me" },
  },

  professionalPublic: {
    me: { method: "GET", path: "/professionals/me" },
    save: { method: "PATCH", path: "/professionals/me" },
    uploadMedia: { method: "POST", path: "/professionals/me/media/{slot}" },
    removeMedia: { method: "DELETE", path: "/professionals/me/media/{slot}" },
  },

  profile: {
    pharmacistMe: { method: "GET", path: "/pharmacist/profile/me" },
    pharmacistUpdate: { method: "PATCH", path: "/pharmacist/profile/me" },
  },

  medications: {
    catalogList: { method: "GET", path: "/medication/catalog" },
    catalogDetail: { method: "GET", path: "/medication/catalog/{medicationId}" },
    catalogCreate: { method: "POST", path: "/medication/catalog" },
    catalogUpdate: { method: "PATCH", path: "/medication/catalog/{medicationId}" },
    catalogDelete: { method: "DELETE", path: "/medication/catalog/{medicationId}" },
    interactions: { method: "GET", path: "/medication/my/interactions/{medicationId}" },
  },

  notifications: {
    unreadCount: { method: "GET", path: "/notifications/unread-count" },
  },

  // OPS-050 — the FAQ/canned-response source is the CONTENT platform
  // (OPS-004 decision #10: KB = content type; one source, no parallel FAQ
  // storage). Published-only browse; the real query contract is q
  // (topic_id/language/page/limit also accepted by the DTO).
  content: {
    articlesList: { method: "GET", path: "/content/articles" },
  },

  // OPS-051 — the Support inbox reads. `ticketsList` is the OPS-043 contract
  // (server-derived scope; repeatable status/priority arrays; 1-based page,
  // limit ≤ 100). `categoriesList` is the OPS-051 read-only taxonomy
  // (enabled-only) that populates the REAL uuid category filter.
  support: {
    ticketsList: { method: "GET", path: "/support/tickets" },
    categoriesList: { method: "GET", path: "/support/categories" },
    // OPS-052 — the ticket detail surface (OPS-042/043/046/047 contracts).
    ticketDetail: { method: "GET", path: "/support/tickets/{ticket_id}" },
    // OPS-082 — doctor-patient care threads ride the SAME conversation
    // model (NO doctor_* surface): open via the ONE support create route.
    doctorThreads: { method: "POST", path: "/support/tickets/doctor-threads" },
    ticketMessages: { method: "GET", path: "/support/tickets/{ticket_id}/messages" },
    ticketMessageCreate: { method: "POST", path: "/support/tickets/{ticket_id}/messages" },
    ticketRead: { method: "PATCH", path: "/support/tickets/{ticket_id}/read" },
    ticketPriority: { method: "PATCH", path: "/support/tickets/{ticket_id}/priority" },
    ticketCategory: { method: "PATCH", path: "/support/tickets/{ticket_id}/category" },
    ticketAssignee: { method: "PATCH", path: "/support/tickets/{ticket_id}/assignee" },
    ticketStatus: { method: "PATCH", path: "/support/tickets/{ticket_id}/status" },
    // OPS-053 — minimum-necessary customer context (audited server-side).
    ticketContext: {
      method: "GET",
      path: "/support/tickets/{ticket_id}/customer-context",
    },
  },

  // OPS-090 — the admin CONTENT workspace consumes the EXISTING content
  // platform routes (backend is the source of truth; zero parallel API).
  // Authorization is server-side `@Roles(ADMIN)` on the whole content admin
  // controller — the repo defines NO `content.*` permission codes, so the
  // panel gates navigation by role only (never as authorization).
  contentAdmin: {
    articlesList: { method: "GET", path: "/content/admin/articles" },
    articleDetail: { method: "GET", path: "/content/admin/articles/{id}" },
    articleCreate: { method: "POST", path: "/content/admin/articles" },
    articleUpdate: { method: "POST", path: "/content/admin/articles/{id}" },
    articleStatus: { method: "POST", path: "/content/admin/articles/{id}/status" },
    articleSchedule: { method: "POST", path: "/content/admin/articles/{id}/schedule" },
    articleQualityGate: { method: "POST", path: "/content/admin/articles/{id}/quality-gate" },
    articleAudit: { method: "GET", path: "/content/admin/articles/{id}/audit" },
    topicsList: { method: "GET", path: "/content/admin/topics" },
    tagsList: { method: "GET", path: "/content/admin/tags" },

    // OPS-091 — taxonomy admin (PURE consumer; the backend forbids a
    // content_topic schema change and adds nothing new here).
    taxonomyLimits: { method: "GET", path: "/content/admin/taxonomy/limits" },
    topicCreate: { method: "POST", path: "/content/admin/topics" },
    topicUpdate: { method: "POST", path: "/content/admin/topics/{id}" },
    topicDelete: { method: "DELETE", path: "/content/admin/topics/{id}" },
    tagCreate: { method: "POST", path: "/content/admin/tags" },
    healthGoalsList: { method: "GET", path: "/content/admin/health-goals" },
    healthGoalCreate: { method: "POST", path: "/content/admin/health-goals" },
    treatmentStagesList: {
      method: "GET",
      path: "/content/admin/treatment-stages",
    },
    treatmentStageCreate: {
      method: "POST",
      path: "/content/admin/treatment-stages",
    },

    // OPS-092 — segments / journeys / campaigns: PURE consumer surfaces, all
    // pre-existing backend routes (zero parallel API, zero invented fields).
    segmentsList: { method: "GET", path: "/content/admin/segments" },
    segmentUpsert: { method: "POST", path: "/content/admin/segments" },
    segmentDetail: { method: "GET", path: "/content/admin/segments/{id}" },
    segmentEstimate: {
      method: "POST",
      path: "/content/admin/segments/{id}/estimate",
    },
    segmentDelete: { method: "DELETE", path: "/content/admin/segments/{id}" },

    journeysList: { method: "GET", path: "/content/admin/journeys" },
    journeyCreate: { method: "POST", path: "/content/admin/journeys" },
    journeyDetail: { method: "GET", path: "/content/admin/journeys/{id}" },
    journeyStepAdd: {
      method: "POST",
      path: "/content/admin/journeys/{id}/steps",
    },
    journeyPublish: {
      method: "POST",
      path: "/content/admin/journeys/{id}/publish",
    },

    campaignsList: { method: "GET", path: "/content/admin/campaigns" },
    campaignCreate: { method: "POST", path: "/content/admin/campaigns" },
    campaignDetail: { method: "GET", path: "/content/admin/campaigns/{id}" },
    campaignUpdate: { method: "POST", path: "/content/admin/campaigns/{id}" },
    campaignSchedule: {
      method: "POST",
      path: "/content/admin/campaigns/{id}/schedule",
    },
    campaignStatus: {
      method: "POST",
      path: "/content/admin/campaigns/{id}/status",
    },
    campaignAnalytics: {
      method: "GET",
      path: "/content/admin/campaigns/{id}/analytics",
    },
    campaignActivationRun: {
      method: "POST",
      path: "/content/admin/campaigns/activation/run",
    },

    // OPS-100 — truthful delivery-channel status (existing aggregate endpoint).
    notificationChannelStatus: {
      method: "GET",
      path: "/admin/notifications/channel-status",
    },
  },

  admin: {
    overview: { method: "GET", path: "/admin/overview" },
    // DASHBOARD UPGRADE — the overview's siblings (same admin.overview.read
    // permission; aggregate-only, no PII). Trend = six real daily series
    // (dense UTC days); health = measured platform checks only.
    overviewTrend: { method: "GET", path: "/admin/overview/trend" },
    overviewHealth: { method: "GET", path: "/admin/overview/health" },
    // OPS-102 — per-workspace operations analytics (aggregate GROUP BY only).
    analyticsSummary: { method: "GET", path: "/admin/analytics/summary" },
    // OPS-054 — Admin support management. Categories ride the canonical
    // support_categories table (slug immutable, NO hard delete — enabled is
    // the lifecycle); the roster/workload reuse the OPS-012 organization
    // surface + the REAL server-side open-count aggregate.
    supportCategoryList: { method: "GET", path: "/admin/support/categories" },
    supportCategoryCreate: { method: "POST", path: "/admin/support/categories" },
    supportCategoryUpdate: {
      method: "PATCH",
      path: "/admin/support/categories/{category_id}",
    },
    supportTeamWorkload: {
      method: "GET",
      path: "/admin/support/teams/{org_id}/workload",
    },
    orgMembersList: {
      method: "GET",
      path: "/admin/organizations/{org_id}/members",
    },
    orgMemberAdd: { method: "POST", path: "/admin/organizations/{org_id}/members" },
    orgMemberStatus: {
      method: "PATCH",
      path: "/admin/organizations/{org_id}/members/{member_id}/status",
    },
    usersList: { method: "GET", path: "/admin/users" },
    // SUPER-ADMIN FOUNDATION §9-§11 — the REAL provisioning surface
    // (OPS-010): invite-create, role change and suspend/activate, all behind
    // users.manage with service-side lockout rules and audit.
    userCreate: { method: "POST", path: "/admin/users" },
    userRole: { method: "PATCH", path: "/admin/users/{user_id}/role" },
    userStatus: { method: "PATCH", path: "/admin/users/{user_id}/status" },
    userPasswordReset: { method: "POST", path: "/admin/users/{user_id}/password-reset" },
    userTemporaryPassword: {
      method: "POST",
      path: "/admin/users/{user_id}/temporary-password",
    },
    userDetail: { method: "GET", path: "/admin/users/{user_id}" },
    userHealth: { method: "GET", path: "/admin/users/{user_id}/health" },
    auditList: { method: "GET", path: "/admin/audit" },
    auditExport: { method: "POST", path: "/admin/audit/export" },
    orgList: { method: "GET", path: "/admin/organizations" },
    pharmacyList: { method: "GET", path: "/admin/pharmacies" },
    doctorList: { method: "GET", path: "/admin/doctors" },
    verificationQueue: { method: "GET", path: "/admin/verifications" },
    verificationApprove: {
      method: "POST",
      path: "/admin/verifications/{entity_type}/{entity_id}/approve",
    },
    verificationReject: {
      method: "POST",
      path: "/admin/verifications/{entity_type}/{entity_id}/reject",
    },
  },

  /**
   * Consolidated consultation lifecycle (owner document 2026-11-07).
   * Paths are declared ONCE here and validated against the committed backend
   * OpenAPI snapshot by src/api/__tests__/apiContract.test.js.
   */
  consultationLifecycle: {
    patientPolicy: { method: "GET", path: "/consultation-lifecycle/patient/policy" },
    providerPolicy: { method: "GET", path: "/consultation-lifecycle/provider/policy" },
    adminPolicy: { method: "GET", path: "/consultation-lifecycle/admin/policy" },
    providerQueue: { method: "GET", path: "/consultation-lifecycle/provider/queue" },
    providerAccept: {
      method: "POST",
      path: "/consultation-lifecycle/provider/cases/{caseId}/accept",
    },
    providerStartChat: {
      method: "POST",
      path: "/consultation-lifecycle/provider/cases/{caseId}/chat/start",
    },
    providerEndRequest: {
      method: "POST",
      path: "/consultation-lifecycle/provider/cases/{caseId}/end-request",
    },
    providerReport: {
      method: "POST",
      path: "/consultation-lifecycle/provider/cases/{caseId}/reports",
    },
    adminEndRequests: { method: "GET", path: "/consultation-lifecycle/admin/end-requests" },
    adminEndReasonReport: {
      method: "GET",
      path: "/consultation-lifecycle/admin/reports/end-reasons",
    },
    adminAppeals: { method: "GET", path: "/consultation-lifecycle/admin/appeals" },
    adminReviewAppeal: {
      method: "PATCH",
      path: "/consultation-lifecycle/admin/appeals/{appealId}",
    },
    adminSurveys: { method: "GET", path: "/consultation-lifecycle/admin/surveys" },
    adminReports: { method: "GET", path: "/consultation-lifecycle/admin/reports" },
    adminResolveReport: {
      method: "PATCH",
      path: "/consultation-lifecycle/admin/reports/{reportId}",
    },
    adminFinancialReport: {
      method: "GET",
      path: "/consultation-lifecycle/admin/reports/financial",
    },
    adminSettlements: { method: "GET", path: "/consultation-lifecycle/admin/settlements" },
    adminConfirmSettlement: {
      method: "POST",
      path: "/consultation-lifecycle/admin/settlements/confirm",
    },
    adminSweep: { method: "POST", path: "/consultation-lifecycle/admin/sweep" },
  },

  /** Launch-readiness Operations Center: real backend endpoints only. */
  consultationOperations: {
    health: { method: "GET", path: "/consultation-lifecycle/admin/health" },
    integrations: { method: "GET", path: "/consultation-lifecycle/admin/integrations" },
    catalog: { method: "GET", path: "/consultation-lifecycle/admin/catalog" },
    approveCatalog: { method: "POST", path: "/consultation-lifecycle/admin/catalog/approve" },
    pendingNotices: { method: "GET", path: "/consultation-lifecycle/admin/pending-notices" },
    notificationTemplates: {
      method: "GET",
      path: "/consultation-lifecycle/admin/notification-templates",
    },
    createNotificationTemplate: {
      method: "POST",
      path: "/consultation-lifecycle/admin/notification-templates",
    },
    approveNotificationTemplate: {
      method: "POST",
      path: "/consultation-lifecycle/admin/notification-templates/{templateId}/approve",
    },
    dispatchNotifications: {
      method: "POST",
      path: "/consultation-lifecycle/admin/notifications/dispatch",
    },
    backupDrills: { method: "GET", path: "/consultation-lifecycle/admin/backup-drills" },
    recordBackupDrill: {
      method: "POST",
      path: "/consultation-lifecycle/admin/backup-drills",
    },
    walletHolds: { method: "GET", path: "/consultation-lifecycle/admin/wallet-holds" },
    expireSubscriptions: {
      method: "POST",
      path: "/consultation-lifecycle/admin/subscriptions/expire",
    },
    commercePolicies: { method: "GET", path: "/consultation-commerce/admin/policies" },
    commercePlans: { method: "GET", path: "/consultation-commerce/admin/plans" },
    commerceIncidents: { method: "GET", path: "/consultation-commerce/admin/incidents" },
    commerceSettlementRuns: {
      method: "GET",
      path: "/consultation-commerce/admin/settlement-runs",
    },
    commerceOpsSummary: { method: "GET", path: "/consultation-commerce/admin/ops-summary" },
    commerceAdminActionLogs: {
      method: "GET",
      path: "/consultation-commerce/admin/admin-action-logs",
    },
  },

  /** Phase 2 & 2.1: Clinical Intake Governance, Question Bank, Builder, Rules, Countries & Retention */
  intakeGovernance: {
    aiBoundaryStatus: { method: "GET", path: "/admin/intake/ai-boundary/status" },
    governanceOverview: { method: "GET", path: "/admin/intake/governance/overview" },
    governanceEvents: { method: "GET", path: "/admin/intake/governance/events" },

    listCountries: { method: "GET", path: "/admin/intake/countries" },
    upsertCountry: { method: "PUT", path: "/admin/intake/countries/{code}" },

    listRetentionPolicies: { method: "GET", path: "/admin/intake/retention/policies" },
    upsertRetentionPolicy: { method: "POST", path: "/admin/intake/retention/policies" },
    approveRetentionPolicy: { method: "POST", path: "/admin/intake/retention/policies/{id}/approve" },
    toggleRetentionPolicy: { method: "POST", path: "/admin/intake/retention/policies/{id}/active" },
    listLegalHolds: { method: "GET", path: "/admin/intake/retention/legal-holds" },
    placeLegalHold: { method: "POST", path: "/admin/intake/retention/legal-holds" },
    releaseLegalHold: { method: "POST", path: "/admin/intake/retention/legal-holds/{id}/release" },
    executeRetentionSweep: { method: "POST", path: "/admin/intake/retention/execute" },
    listRetentionEvents: { method: "GET", path: "/admin/intake/retention/events" },

    listTopics: { method: "GET", path: "/admin/intake/topics" },
    createTopic: { method: "POST", path: "/admin/intake/topics" },
    updateTopic: { method: "PATCH", path: "/admin/intake/topics/{id}" },
    newTopicVersion: { method: "POST", path: "/admin/intake/topics/{id}/new-version" },
    submitTopic: { method: "POST", path: "/admin/intake/topics/{id}/submit" },
    publishTopic: { method: "POST", path: "/admin/intake/topics/{id}/publish" },
    deprecateTopic: { method: "POST", path: "/admin/intake/topics/{id}/deprecate" },

    listQuestions: { method: "GET", path: "/admin/intake/questions" },
    createQuestion: { method: "POST", path: "/admin/intake/questions" },
    updateQuestion: { method: "PATCH", path: "/admin/intake/questions/{id}" },
    duplicateQuestion: { method: "POST", path: "/admin/intake/questions/{id}/duplicate" },
    newQuestionVersion: { method: "POST", path: "/admin/intake/questions/{id}/new-version" },
    submitQuestion: { method: "POST", path: "/admin/intake/questions/{id}/submit" },
    publishQuestion: { method: "POST", path: "/admin/intake/questions/{id}/publish" },
    deprecateQuestion: { method: "POST", path: "/admin/intake/questions/{id}/deprecate" },

    listQuestionnaires: { method: "GET", path: "/admin/intake/questionnaires" },
    createQuestionnaire: { method: "POST", path: "/admin/intake/questionnaires" },
    updateQuestionnaire: { method: "PATCH", path: "/admin/intake/questionnaires/{id}" },
    newQuestionnaireVersion: { method: "POST", path: "/admin/intake/questionnaires/{id}/new-version" },
    submitQuestionnaire: { method: "POST", path: "/admin/intake/questionnaires/{id}/submit" },
    publishQuestionnaire: { method: "POST", path: "/admin/intake/questionnaires/{id}/publish" },
    suspendQuestionnaire: { method: "POST", path: "/admin/intake/questionnaires/{id}/suspend" },
    deprecateQuestionnaire: { method: "POST", path: "/admin/intake/questionnaires/{id}/deprecate" },

    listRules: { method: "GET", path: "/admin/intake/rules" },
    createRule: { method: "POST", path: "/admin/intake/rules" },
    updateRule: { method: "PATCH", path: "/admin/intake/rules/{id}" },
    newRuleVersion: { method: "POST", path: "/admin/intake/rules/{id}/new-version" },
    previewRule: { method: "POST", path: "/admin/intake/rules/preview" },
    submitRule: { method: "POST", path: "/admin/intake/rules/{id}/submit" },
    publishRule: { method: "POST", path: "/admin/intake/rules/{id}/publish" },
    suspendRule: { method: "POST", path: "/admin/intake/rules/{id}/suspend" },
    deprecateRule: { method: "POST", path: "/admin/intake/rules/{id}/deprecate" },
    archiveRule: { method: "POST", path: "/admin/intake/rules/{id}/archive" },
  },

  /** Phase 2: Clinical Specialist Review & Proposal Surface (Doctors / Pharmacists) */
  intakeClinicalReview: {
    queue: { method: "GET", path: "/clinical-review/intake/queue" },
    approvedQuestions: { method: "GET", path: "/clinical-review/intake/approved-questions" },
    proposeQuestion: { method: "POST", path: "/clinical-review/intake/proposals/questions" },
    startReview: { method: "POST", path: "/clinical-review/intake/{entity_type}/{id}/start" },
    decideReview: { method: "POST", path: "/clinical-review/intake/{entity_type}/{id}/decide" },
  },

  /** Phase 2: Consultation-Bound Data Sharing Governance, Clinical Summary & Adherence */
  dataSharing: {
    adminAudit: { method: "GET", path: "/admin/data-sharing/audit" },
    caseState: { method: "GET", path: "/service-cases/{case_id}/data-sharing" },
    caseIntakeSummary: { method: "GET", path: "/service-cases/{case_id}/data-sharing/intake-summary" },
    createRequest: { method: "POST", path: "/service-cases/{case_id}/data-sharing/requests" },
    readSharedData: { method: "GET", path: "/service-cases/{case_id}/data-sharing/shared/{data_type}" },
    sharedAttachmentSignedUrl: {
      method: "GET",
      path: "/service-cases/{case_id}/data-sharing/shared/attachments/{attachment_id}/signed-url",
    },
    sharedAttachmentContent: {
      method: "GET",
      path: "/service-cases/{case_id}/data-sharing/shared/attachments/{attachment_id}/content",
    },
  },

  /** Phase 3: Safety Engine Governance & Urgent Clinical Escalation Queue */
  safety: {
    preIntakeGuidance: { method: "GET", path: "/safety/pre-intake-guidance" },
    policy: { method: "GET", path: "/safety/policy" },
    policyHistory: { method: "GET", path: "/safety/policies/history" },
    updatePolicy: { method: "POST", path: "/safety/policies" },

    protocols: { method: "GET", path: "/safety/protocols" },
    createProtocol: { method: "POST", path: "/safety/protocols" },
    updateProtocol: { method: "PATCH", path: "/safety/protocols/{protocolId}" },
    submitProtocol: { method: "POST", path: "/safety/protocols/{protocolId}/submit" },
    claimProtocolReview: { method: "POST", path: "/safety/protocols/{protocolId}/claim-review" },
    decideProtocolReview: { method: "POST", path: "/safety/protocols/{protocolId}/review-decision" },
    publishProtocol: { method: "POST", path: "/safety/protocols/{protocolId}/publish" },

    rules: { method: "GET", path: "/safety/rules" },
    createRule: { method: "POST", path: "/safety/rules" },
    updateRule: { method: "PATCH", path: "/safety/rules/{ruleId}" },
    submitRule: { method: "POST", path: "/safety/rules/{ruleId}/submit" },
    claimRuleReview: { method: "POST", path: "/safety/rules/{ruleId}/claim-review" },
    decideRuleReview: { method: "POST", path: "/safety/rules/{ruleId}/review-decision" },
    publishRule: { method: "POST", path: "/safety/rules/{ruleId}/publish" },
    suspendRule: { method: "POST", path: "/safety/rules/{ruleId}/suspend" },
    validateRule: { method: "POST", path: "/safety/rules/validate" },
    validateProtocol: { method: "POST", path: "/safety/protocols/validate" },
    deprecateProtocol: {
      method: "POST",
      path: "/safety/protocols/{protocolId}/deprecate",
    },
    archiveProtocol: {
      method: "POST",
      path: "/safety/protocols/{protocolId}/archive",
    },
    deprecateRule: { method: "POST", path: "/safety/rules/{ruleId}/deprecate" },
    archiveRule: { method: "POST", path: "/safety/rules/{ruleId}/archive" },
    overdueEscalations: { method: "GET", path: "/safety/escalations/overdue" },
    reviewDueGovernance: { method: "GET", path: "/safety/governance/review-due" },

    escalations: { method: "GET", path: "/safety/escalations" },
    claimEscalation: { method: "POST", path: "/safety/escalations/{escalationId}/claim" },
    resolveEscalation: { method: "POST", path: "/safety/escalations/{escalationId}/resolve" },

    incidents: { method: "GET", path: "/safety/incidents" },
    createIncident: { method: "POST", path: "/safety/incidents" },
    reportComplaint: { method: "POST", path: "/safety/incidents/report" },
    updateIncident: { method: "PATCH", path: "/safety/incidents/{incidentId}" },

    reportInSessionDeterioration: {
      method: "POST",
      path: "/safety/sessions/{serviceCaseId}/deterioration",
    },
    createFollowup: {
      method: "POST",
      path: "/safety/sessions/{serviceCaseId}/followups",
    },
    listSessionFollowups: {
      method: "GET",
      path: "/safety/sessions/{serviceCaseId}/followups",
    },
    listFollowups: { method: "GET", path: "/safety/followups" },
    respondFollowup: {
      method: "POST",
      path: "/safety/followups/{followupId}/respond",
    },

    governanceEvents: { method: "GET", path: "/safety/governance-events" },
  },

  /** Phase 3: Care Matching Engine Policies, Provider Availability & Ops Trace */
  careMatching: {
    policies: { method: "GET", path: "/matching/policies" },
    updatePolicy: { method: "POST", path: "/matching/policies" },

    careRequests: { method: "GET", path: "/matching/care-requests" },
    careRequestDetail: { method: "GET", path: "/matching/care-requests/{careRequestId}" },
    listActiveRequests: { method: "GET", path: "/matching/ops/requests" },
    opsTrace: { method: "GET", path: "/matching/ops/requests/{careRequestId}/trace" },
    sweepExpiredOffers: { method: "POST", path: "/matching/ops/offers/sweep-expired" },
    listOutbox: { method: "GET", path: "/matching/ops/outbox" },
    dispatchOutbox: { method: "POST", path: "/matching/ops/outbox/dispatch" },

    providerEligibility: { method: "GET", path: "/matching/provider/eligibility" },
    providerProfile: { method: "GET", path: "/matching/provider/operational-profile" },
    upsertProviderProfile: { method: "PUT", path: "/matching/provider/operational-profile" },
    replaceProviderWindows: { method: "PUT", path: "/matching/provider/availability-windows" },
    createProviderSlots: { method: "POST", path: "/matching/provider/slots" },
    deleteProviderSlot: { method: "DELETE", path: "/matching/provider/slots/{slotId}" },
    providerOffers: { method: "GET", path: "/matching/provider/offers" },
    respondProviderOffer: { method: "POST", path: "/matching/provider/offers/{offerId}/respond" },
    providerAssignments: { method: "GET", path: "/matching/provider/assignments" },
    startCareSession: { method: "POST", path: "/matching/assignments/{assignmentId}/start-session" },
  },

  /** Phase 4: Scheduling, Booking & Finance */
  booking: {
    createHold: { method: "POST", path: "/booking/holds" },
    myBookings: { method: "GET", path: "/booking/mine" },
    providerBookings: { method: "GET", path: "/booking/provider/mine" },
    bookingDetail: { method: "GET", path: "/booking/{bookingId}" },
    cancelBooking: { method: "POST", path: "/booking/{bookingId}/cancel" },
    rescheduleBooking: { method: "POST", path: "/booking/{bookingId}/reschedule" },
    recordAttendance: { method: "POST", path: "/booking/{bookingId}/attendance" },
    initiatePayment: { method: "POST", path: "/booking/{bookingId}/payment/initiate" },
    payWithWallet: { method: "POST", path: "/booking/{bookingId}/payment/wallet" },
    verifyPayment: { method: "POST", path: "/booking/{bookingId}/payment/verify" },
    bookingPayment: { method: "GET", path: "/booking/{bookingId}/payment" },
    requestRefund: { method: "POST", path: "/booking/{bookingId}/refund" },
    providerAvailability: { method: "GET", path: "/booking/providers/{providerUserId}/availability" },
    generateSlots: { method: "POST", path: "/booking/providers/{providerUserId}/slots/generate" },
    replaceExceptions: { method: "POST", path: "/booking/providers/{providerUserId}/exceptions" },
    confirmBooking: { method: "POST", path: "/booking/{bookingId}/confirm" },
    rejectBooking: { method: "POST", path: "/booking/{bookingId}/reject" },
    directBooking: { method: "POST", path: "/booking/direct" },
    weeklySchedule: { method: "GET", path: "/booking/providers/{providerUserId}/schedule/weekly" },
    updateWeeklySchedule: { method: "PUT", path: "/booking/providers/{providerUserId}/schedule/weekly" },
    dailyOverride: { method: "POST", path: "/booking/providers/{providerUserId}/schedule/daily" },
    previewConflicts: { method: "POST", path: "/booking/providers/{providerUserId}/schedule/preview-conflicts" },
    providerWaitlist: { method: "GET", path: "/booking/providers/{providerUserId}/waitlist" },
    processWaitlistRelease: { method: "POST", path: "/booking/waitlist/process-released" },
    delegateStaff: { method: "POST", path: "/booking/providers/{providerUserId}/staff" },
    listDelegatedStaff: { method: "GET", path: "/booking/providers/{providerUserId}/staff" },
    accessibleProviders: { method: "GET", path: "/booking/staff/accessible-providers" },
    providerAnalytics: { method: "GET", path: "/booking/providers/{providerUserId}/analytics" },
    opsAnalytics: { method: "GET", path: "/booking/ops/analytics" },
    providerLocations: { method: "GET", path: "/booking/providers/{providerUserId}/locations" },
    createProviderLocation: { method: "POST", path: "/booking/providers/{providerUserId}/locations" },
    deleteProviderLocation: { method: "DELETE", path: "/booking/providers/{providerUserId}/locations/{locationId}" },
    providerServices: { method: "GET", path: "/booking/providers/{providerUserId}/services" },

    opsBookings: { method: "GET", path: "/booking/ops/bookings" },
    opsTransactions: { method: "GET", path: "/booking/ops/transactions" },
    opsPayouts: { method: "GET", path: "/booking/ops/payouts" },
    processPayout: { method: "POST", path: "/booking/ops/payouts/{payoutId}/process" },
    confirmPayout: { method: "POST", path: "/booking/ops/payouts/{payoutId}/confirm" },
    releasePayoutHold: { method: "POST", path: "/booking/ops/payouts/{payoutId}/release-hold" },
    opsCommissions: { method: "GET", path: "/booking/ops/commissions" },
    listPolicies: { method: "GET", path: "/booking/ops/policies/{kind}" },
    createPolicyVersion: { method: "POST", path: "/booking/ops/policies/{kind}" },
    activatePolicy: { method: "POST", path: "/booking/ops/policies/{kind}/{version}/activate" },
    validatePromotion: { method: "POST", path: "/booking/promotions/validate" },
    createPromotion: { method: "POST", path: "/booking/promotions" },
    listPromotions: { method: "GET", path: "/booking/promotions" },
    togglePromotion: { method: "POST", path: "/booking/promotions/{promotionId}/toggle" },
    listPromotionRedemptions: { method: "GET", path: "/booking/promotions/{promotionId}/redemptions" },
    listAllPromotionRedemptions: { method: "GET", path: "/booking/promotions/redemptions/all" },
    listDiscountRules: { method: "GET", path: "/booking/schedule/discount-rules" },
    createDiscountRule: { method: "POST", path: "/booking/schedule/discount-rules" },
    toggleDiscountRule: { method: "POST", path: "/booking/schedule/discount-rules/{ruleId}/toggle" },
    deleteDiscountRule: { method: "DELETE", path: "/booking/schedule/discount-rules/{ruleId}" },
    ensurePayout: { method: "POST", path: "/booking/ops/bookings/{bookingId}/ensure-payout" },
    ensureCommission: { method: "POST", path: "/booking/ops/bookings/{bookingId}/ensure-commission" },
    expireHolds: { method: "POST", path: "/booking/ops/bookings/expire-holds" },
    expireStalePayments: { method: "POST", path: "/booking/ops/payments/expire-stale" },
  },

  /** Phase 5: Consultation Engine */
  consultation: {
    createClinicalRecord: { method: "POST", path: "/consultation/clinical-records" },
    clinicalRecordDetail: { method: "GET", path: "/consultation/clinical-records/{recordId}" },
    clinicalRecordVersions: { method: "GET", path: "/consultation/clinical-records/{recordId}/versions" },
    updateClinicalRecord: { method: "POST", path: "/consultation/clinical-records/{recordId}/update" },
    finalizeClinicalRecord: { method: "POST", path: "/consultation/clinical-records/{recordId}/finalize" },
    amendClinicalRecord: { method: "POST", path: "/consultation/clinical-records/{recordId}/amend" },
    createFinding: { method: "POST", path: "/consultation/clinical-records/{recordId}/findings" },
    carePlanItems: { method: "POST", path: "/consultation/clinical-records/{recordId}/care-plans" },
    sendMessage: { method: "POST", path: "/consultation/conversations/{conversationId}/messages" },
    closeConversation: { method: "POST", path: "/consultation/conversations/{conversationId}/close" },
    markDelivered: { method: "POST", path: "/consultation/messages/{messageId}/delivered" },
    markRead: { method: "POST", path: "/consultation/messages/{messageId}/read" },
    createCall: { method: "POST", path: "/consultation/calls" },
    transitionCall: { method: "POST", path: "/consultation/calls/{callId}/transition" },
    createReferral: { method: "POST", path: "/consultation/referrals" },
    transitionReferral: { method: "POST", path: "/consultation/referrals/{referralId}/transition" },
    createFollowUp: { method: "POST", path: "/consultation/follow-ups" },
    transitionFollowUp: { method: "POST", path: "/consultation/follow-ups/{followUpId}/transition" },
    createConsent: { method: "POST", path: "/consultation/consents" },
    revokeConsent: { method: "POST", path: "/consultation/consents/{consentId}/revoke" },
    startSession: { method: "POST", path: "/consultation/sessions/{serviceCaseId}/start" },
    endSession: { method: "POST", path: "/consultation/sessions/{serviceCaseId}/end" },
    sessionDetail: { method: "GET", path: "/consultation/sessions/{serviceCaseId}" },
    uploadAttachment: { method: "POST", path: "/consultation/attachments/upload" },
    getSignedUrl: { method: "GET", path: "/consultation/attachments/{attachmentId}/signed-url" },
    listAttachments: { method: "GET", path: "/consultation/attachments/case/{caseId}" },
    recordAttendance: { method: "POST", path: "/consultation/sessions/{serviceCaseId}/attendance" },
    recordDelay: { method: "POST", path: "/consultation/sessions/{serviceCaseId}/delay" },
    recordInterruption: { method: "POST", path: "/consultation/sessions/{serviceCaseId}/interruption" },
    recordRecovery: { method: "POST", path: "/consultation/sessions/{serviceCaseId}/recovery" },
    getJourney: { method: "GET", path: "/consultation/journeys/{patientUserId}" },
    createJourney: { method: "POST", path: "/consultation/journeys" },
  },

  serviceEcosystem: {
    professions: { method: "GET", path: "/provider/governance/professions" },
    interventions: { method: "GET", path: "/service-ecosystem/interventions" },
    upsertIntervention: { method: "POST", path: "/service-ecosystem/interventions" },
    serviceInterventions: { method: "GET", path: "/service-ecosystem/services/{id}/interventions" },
    linkServiceIntervention: { method: "POST", path: "/service-ecosystem/services/interventions/link" },
    unlinkServiceIntervention: { method: "DELETE", path: "/service-ecosystem/services/{serviceTypeId}/interventions/{interventionId}" },
    serviceDeliveryModes: { method: "GET", path: "/service-ecosystem/services/{id}/delivery-modes" },
    upsertServiceDeliveryMode: { method: "POST", path: "/service-ecosystem/services/delivery-modes" },
    serviceTopics: { method: "GET", path: "/service-ecosystem/services/{id}/topics" },
    linkServiceTopic: { method: "POST", path: "/service-ecosystem/services/topics/link" },
    unlinkServiceTopic: { method: "DELETE", path: "/service-ecosystem/services/{serviceTypeId}/topics/{topicCode}" },
    serviceFullEcosystem: { method: "GET", path: "/service-ecosystem/services/{id}/full-summary" },
    verifyProviderLicense: { method: "PATCH", path: "/provider/governance/licenses/{id}/verify" },
    verifyProviderQualification: { method: "PATCH", path: "/provider/governance/qualifications/{id}/verify" },
    authorizeProviderScope: { method: "POST", path: "/provider/governance/scopes/authorize" },
    providerCredentials: { method: "GET", path: "/provider/governance/providers/{userId}/credentials" },
  },

  /** Phase 6: Care Community Foundation & Contents Engine */
  community: {
    applications: { method: "GET", path: "/admin/community/applications" },
    review: { method: "POST", path: "/admin/community/{communityId}/review" },
    all: { method: "GET", path: "/admin/community/all" },
    suspend: { method: "POST", path: "/admin/community/{communityId}/suspend" },
    restore: { method: "POST", path: "/admin/community/{communityId}/restore" },
    reports: { method: "GET", path: "/admin/community/reports" },
    resolveReport: { method: "POST", path: "/admin/community/reports/{reportId}/resolve" },
    moderationActions: { method: "GET", path: "/admin/community/moderation-actions" },
    appeals: { method: "GET", path: "/admin/community/appeals" },
    reviewAppeal: { method: "POST", path: "/admin/community/appeals/{appealId}/review" },
    analyzeSeo: { method: "POST", path: "/community/analyze/seo" },
    analyzeReadability: { method: "POST", path: "/community/analyze/readability" },
    analyzeMedicalSafety: { method: "POST", path: "/community/analyze/medical-safety" },
    knowledgeGraph: { method: "GET", path: "/community/knowledge-graph" },
    linkSuggestions: { method: "GET", path: "/community/link-suggestions" },
    postSeoMeta: { method: "GET", path: "/community/posts/{postId}/seo-meta" },
    postRevisions: { method: "GET", path: "/community/posts/{postId}/revisions" },
    pendingPosts: { method: "GET", path: "/admin/community/pending-posts" },
    reviewPost: { method: "POST", path: "/admin/community/posts/{postId}/review" },
    feedOverview: { method: "GET", path: "/admin/community/feed/overview" },
    publishers: { method: "GET", path: "/admin/community/publishers" },
    decidePublisher: { method: "POST", path: "/admin/community/publishers/{userId}/decision" },
    hashtagsAdmin: { method: "GET", path: "/admin/community/hashtags" },
    saveHashtagAdmin: { method: "POST", path: "/admin/community/hashtags" },
    mergeHashtagsAdmin: { method: "POST", path: "/admin/community/hashtags/merge" },
    rankingConfig: { method: "GET", path: "/admin/community/ranking/config" },
    rankingHistory: { method: "GET", path: "/admin/community/ranking/history" },
    simulateRanking: { method: "POST", path: "/admin/community/ranking/config/simulate" },
    updateRankingConfig: { method: "PUT", path: "/admin/community/ranking/config" },
    rollbackRankingConfig: { method: "POST", path: "/admin/community/ranking/config/rollback" },
    cases: { method: "GET", path: "/admin/community/cases" },
    submitScientificReview: { method: "POST", path: "/admin/community/posts/{postId}/scientific-review" },
    topicsAdmin: { method: "GET", path: "/admin/community/topics" },
    topicTreeAdmin: { method: "GET", path: "/admin/community/topics/tree" },
    topicGroupedAdmin: { method: "GET", path: "/admin/community/topics/grouped" },
    topicBusinessLinkages: { method: "GET", path: "/admin/community/topics/{topicId}/business-linkages" },
    addTopicBusinessLinkage: { method: "POST", path: "/admin/community/topics/{topicId}/business-linkages" },
    removeTopicBusinessLinkage: { method: "DELETE", path: "/admin/community/topics/business-linkages/{linkageId}" },
    createTopicAdmin: { method: "POST", path: "/admin/community/topics" },
    updateTopicAdmin: { method: "PATCH", path: "/admin/community/topics/{topicId}" },
    moveTopicAdmin: { method: "POST", path: "/admin/community/topics/{topicId}/move" },
    mergeTopicsAdmin: { method: "POST", path: "/admin/community/topics/merge" },
    archiveTopicAdmin: { method: "POST", path: "/admin/community/topics/{topicId}/archive" },
    activateTopicAdmin: { method: "POST", path: "/admin/community/topics/{topicId}/activate" },
    topicHistoryAdmin: { method: "GET", path: "/admin/community/topics/{topicId}/history" },
    discoveryConfig: { method: "GET", path: "/admin/community/discovery/config" },
    discoveryConfigHistory: { method: "GET", path: "/admin/community/discovery/config/history" },
    updateDiscoveryConfig: { method: "POST", path: "/admin/community/discovery/config" },
    simulateDiscoveryConfig: { method: "POST", path: "/admin/community/discovery/config/simulate" },
    rollbackDiscoveryConfig: { method: "POST", path: "/admin/community/discovery/config/rollback/{version}" },
    discoveryAnalytics: { method: "GET", path: "/admin/community/discovery/analytics" },
    campaignsAdmin: { method: "GET", path: "/admin/community/campaigns" },
    campaignDetailAdmin: { method: "GET", path: "/admin/community/campaigns/{campaignId}" },
    createCampaignAdmin: { method: "POST", path: "/admin/community/campaigns" },
    updateCampaignAdmin: { method: "PATCH", path: "/admin/community/campaigns/{campaignId}" },
    pauseCampaignAdmin: { method: "POST", path: "/admin/community/campaigns/{campaignId}/pause" },
    resumeCampaignAdmin: { method: "POST", path: "/admin/community/campaigns/{campaignId}/resume" },
    archiveCampaignAdmin: { method: "POST", path: "/admin/community/campaigns/{campaignId}/archive" },
    campaignAnalyticsAdmin: { method: "GET", path: "/admin/community/campaigns/{campaignId}/analytics" },
    shelvesAdmin: { method: "GET", path: "/admin/community/shelves" },
    createShelfAdmin: { method: "POST", path: "/admin/community/shelves" },
    updateShelfAdmin: { method: "PUT", path: "/admin/community/shelves/{shelfId}" },
    deleteShelfAdmin: { method: "DELETE", path: "/admin/community/shelves/{shelfId}" },
    reorderShelvesAdmin: { method: "POST", path: "/admin/community/shelves/reorder" },
    addShelfItemAdmin: { method: "POST", path: "/admin/community/shelves/{shelfId}/items" },
    removeShelfItemAdmin: { method: "DELETE", path: "/admin/community/shelves/{shelfId}/items/{itemId}" },
    taxonomyAuditLogs: { method: "GET", path: "/admin/community/taxonomy/audit-logs" },
    taxonomyVersions: { method: "GET", path: "/admin/community/taxonomy/versions" },
    createTaxonomySnapshot: { method: "POST", path: "/admin/community/taxonomy/versions" },
    restoreTaxonomyVersion: { method: "POST", path: "/admin/community/taxonomy/versions/{version}/restore" },
    topicRelationships: { method: "GET", path: "/admin/community/topics/{topicId}/relationships" },
    addTopicRelationship: { method: "POST", path: "/admin/community/topics/{topicId}/relationships" },
    removeTopicRelationship: { method: "DELETE", path: "/admin/community/topics/relationships/{relId}" },
    exportTaxonomy: { method: "GET", path: "/admin/community/taxonomy/export" },
    importTaxonomy: { method: "POST", path: "/admin/community/taxonomy/import" },
    taxonomyCoverage: { method: "GET", path: "/admin/community/taxonomy/coverage" },
    searchAnalytics: { method: "GET", path: "/admin/community/search/analytics" },
    searchSynonyms: { method: "GET", path: "/admin/community/search/synonyms" },
    searchPopularPresets: { method: "GET", path: "/admin/community/search/popular-presets" },
    savePopularPreset: { method: "POST", path: "/admin/community/search/popular-presets" },
    deletePopularPreset: { method: "DELETE", path: "/admin/community/search/popular-presets/{presetId}" },
  },
};

/** Substitute `{param}` placeholders with concrete values. */
export function buildPath(endpoint, params = {}) {
  return Object.entries(params).reduce(
    (path, [key, value]) => path.replace(`{${key}}`, encodeURIComponent(value)),
    endpoint.path,
  );
}
