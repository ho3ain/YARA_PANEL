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

  // ── Pending Publication Queue ──────────────────────────────────────
  listPendingPosts: (params) =>
    request(ENDPOINTS.community.pendingPosts, { query: params }),

  reviewPendingPost: (postId, data) =>
    request(ENDPOINTS.community.reviewPost, {
      params: { postId },
      data,
    }),

  // ── Author Policies ────────────────────────────────────────────────
  listAuthorPolicies: () =>
    request(ENDPOINTS.community.authorPolicies),

  updateAuthorPolicy: (userId, data) =>
    request(ENDPOINTS.community.updateAuthorPolicy, {
      params: { userId },
      data,
    }),

  // ── Scientific Reviewers ───────────────────────────────────────────
  listReviewers: () =>
    request(ENDPOINTS.community.reviewers),

  updateReviewer: (userId, data) =>
    request(ENDPOINTS.community.updateReviewer, {
      params: { userId },
      data,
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

  // ── Analysis & Knowledge Engines ───────────────────────────────────
  analyzeSeo: (data) =>
    request(ENDPOINTS.community.analyzeSeo, { data }),

  analyzeReadability: (data) =>
    request(ENDPOINTS.community.analyzeReadability, { data }),

  analyzeMedicalSafety: (data) =>
    request(ENDPOINTS.community.analyzeMedicalSafety, { data }),

  getKnowledgeGraph: () =>
    request(ENDPOINTS.community.knowledgeGraph),

  getLinkSuggestions: (params) =>
    request(ENDPOINTS.community.linkSuggestions, { query: params }),

  getPostSeoMeta: (postId) =>
    request(ENDPOINTS.community.postSeoMeta, { params: { postId } }),

  // ── Community Feed Management & Governance (Frozen V1) ───────────────
  getFeedOverview: () =>
    request(ENDPOINTS.community.feedOverview),

  listPublishers: (params) =>
    request(ENDPOINTS.community.publishers, { query: params }),

  decidePublisher: (userId, data) =>
    request(ENDPOINTS.community.decidePublisher, {
      params: { userId },
      data,
    }),

  listHashtagsAdmin: (params) =>
    request(ENDPOINTS.community.hashtagsAdmin, { query: params }),

  saveHashtagAdmin: (data) =>
    request(ENDPOINTS.community.saveHashtagAdmin, { data }),

  mergeHashtagsAdmin: (data) =>
    request(ENDPOINTS.community.mergeHashtagsAdmin, { data }),

  getRankingConfig: () =>
    request(ENDPOINTS.community.rankingConfig),

  getRankingHistory: () =>
    request(ENDPOINTS.community.rankingHistory),

  simulateRankingConfig: (data) =>
    request(ENDPOINTS.community.simulateRanking, { data }),

  updateRankingConfig: (data) =>
    request(ENDPOINTS.community.updateRankingConfig, { data }),

  rollbackRankingConfig: (targetVersion) =>
    request(ENDPOINTS.community.rollbackRankingConfig, {
      data: { target_version: targetVersion },
    }),

  listCases: (params) =>
    request(ENDPOINTS.community.cases, { query: params }),

  submitScientificReview: (postId, data) =>
    request(ENDPOINTS.community.submitScientificReview, {
      params: { postId },
      data,
    }),

  getPostRevisions: (postId) =>
    request(ENDPOINTS.community.postRevisions, { params: { postId } }),
};

export default communityApi;
