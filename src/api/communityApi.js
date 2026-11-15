import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

export const communityApi = {
  // ── Admin Governance & Review Queue ─────────────────────────────────
  listPendingApplications: (params) =>
    request(ENDPOINTS.community.applications, { query: params }),

  reviewCommunity: (communityId, data) =>
    request(ENDPOINTS.community.review, {
      params: { communityId },
      data,
    }),

  listAllCommunities: (params) =>
    request(ENDPOINTS.community.all, { query: params }),

  suspendCommunity: (communityId, data) =>
    request(ENDPOINTS.community.suspend, {
      params: { communityId },
      data,
    }),

  restoreCommunity: (communityId) =>
    request(ENDPOINTS.community.restore, {
      params: { communityId },
    }),

  // ── Reports & Content Moderation ───────────────────────────────────
  listAllReports: (params) =>
    request(ENDPOINTS.community.reports, { query: params }),

  resolveReport: (reportId, data) =>
    request(ENDPOINTS.community.resolveReport, {
      params: { reportId },
      data,
    }),

  // ── Moderation Actions & Appeals ───────────────────────────────────
  listModerationActions: (params) =>
    request(ENDPOINTS.community.moderationActions, { query: params }),

  listAppeals: (params) =>
    request(ENDPOINTS.community.appeals, { query: params }),

  reviewAppeal: (appealId, data) =>
    request(ENDPOINTS.community.reviewAppeal, {
      params: { appealId },
      data,
    }),
};

export default communityApi;
