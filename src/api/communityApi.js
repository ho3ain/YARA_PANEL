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

  // ── Topic Taxonomy Admin Methods ──────────────────────────────────
  listTopicsAdmin: (params) =>
    request(ENDPOINTS.community.topicsAdmin, { query: params }),

  getTopicTreeAdmin: () =>
    request(ENDPOINTS.community.topicTreeAdmin),

  getGroupedTopicsAdmin: () =>
    request(ENDPOINTS.community.topicGroupedAdmin),

  listTopicBusinessLinkages: (topicId) =>
    request(ENDPOINTS.community.topicBusinessLinkages, { params: { topicId } }),

  addTopicBusinessLinkage: (topicId, data) =>
    request(ENDPOINTS.community.addTopicBusinessLinkage, { params: { topicId }, data }),

  removeTopicBusinessLinkage: (linkageId) =>
    request(ENDPOINTS.community.removeTopicBusinessLinkage, { params: { linkageId } }),

  createTopicAdmin: (data) =>
    request(ENDPOINTS.community.createTopicAdmin, { data }),

  updateTopicAdmin: (topicId, data) =>
    request(ENDPOINTS.community.updateTopicAdmin, {
      params: { topicId },
      data,
    }),

  moveTopicAdmin: (topicId, parentId) =>
    request(ENDPOINTS.community.moveTopicAdmin, {
      params: { topicId },
      data: { parent_id: parentId },
    }),

  mergeTopicsAdmin: (data) =>
    request(ENDPOINTS.community.mergeTopicsAdmin, { data }),

  archiveTopicAdmin: (topicId) =>
    request(ENDPOINTS.community.archiveTopicAdmin, {
      params: { topicId },
    }),

  activateTopicAdmin: (topicId) =>
    request(ENDPOINTS.community.activateTopicAdmin, {
      params: { topicId },
    }),

  getTopicHistoryAdmin: (topicId) =>
    request(ENDPOINTS.community.topicHistoryAdmin, {
      params: { topicId },
    }),

  // ── Discovery Engine Governance ───────────────────────────────────
  getDiscoveryConfig: () =>
    request(ENDPOINTS.community.discoveryConfig),

  getDiscoveryConfigHistory: () =>
    request(ENDPOINTS.community.discoveryConfigHistory),

  updateDiscoveryConfig: (data) =>
    request(ENDPOINTS.community.updateDiscoveryConfig, { data }),

  simulateDiscoveryConfig: (data) =>
    request(ENDPOINTS.community.simulateDiscoveryConfig, { data }),

  rollbackDiscoveryConfig: (version) =>
    request(ENDPOINTS.community.rollbackDiscoveryConfig, {
      params: { version },
    }),

  getDiscoveryAnalytics: () =>
    request(ENDPOINTS.community.discoveryAnalytics),

  // ── Sponsored Creative Campaigns & Analytics ──────────────────────
  listCampaignsAdmin: (params) =>
    request(ENDPOINTS.community.campaignsAdmin, { query: params }),

  getCampaignDetailAdmin: (campaignId) =>
    request(ENDPOINTS.community.campaignDetailAdmin, {
      params: { campaignId },
    }),

  createCampaignAdmin: (data) =>
    request(ENDPOINTS.community.createCampaignAdmin, { data }),

  updateCampaignAdmin: (campaignId, data) =>
    request(ENDPOINTS.community.updateCampaignAdmin, {
      params: { campaignId },
      data,
    }),

  pauseCampaignAdmin: (campaignId) =>
    request(ENDPOINTS.community.pauseCampaignAdmin, {
      params: { campaignId },
    }),

  resumeCampaignAdmin: (campaignId) =>
    request(ENDPOINTS.community.resumeCampaignAdmin, {
      params: { campaignId },
    }),

  archiveCampaignAdmin: (campaignId) =>
    request(ENDPOINTS.community.archiveCampaignAdmin, {
      params: { campaignId },
    }),

  getCampaignAnalyticsAdmin: (campaignId) =>
    request(ENDPOINTS.community.campaignAnalyticsAdmin, {
      params: { campaignId },
    }),

  // ── Explore Shelves & Layouts ───────────────────────────────────────
  listShelvesAdmin: () =>
    request(ENDPOINTS.community.shelvesAdmin),

  createShelfAdmin: (data) =>
    request(ENDPOINTS.community.createShelfAdmin, { data }),

  updateShelfAdmin: (shelfId, data) =>
    request(ENDPOINTS.community.updateShelfAdmin, {
      params: { shelfId },
      data,
    }),

  deleteShelfAdmin: (shelfId) =>
    request(ENDPOINTS.community.deleteShelfAdmin, {
      params: { shelfId },
    }),

  reorderShelvesAdmin: (shelfIds) =>
    request(ENDPOINTS.community.reorderShelvesAdmin, {
      data: { shelf_ids: shelfIds },
    }),

  addShelfItemAdmin: (shelfId, data) =>
    request(ENDPOINTS.community.addShelfItemAdmin, {
      params: { shelfId },
      data,
    }),

  removeShelfItemAdmin: (shelfId, itemId) =>
    request(ENDPOINTS.community.removeShelfItemAdmin, {
      params: { shelfId, itemId },
    }),

  // ── Taxonomy History, Audit & Version Snapshots ─────────────────────
  listTaxonomyAuditLogs: (topicId) =>
    request(ENDPOINTS.community.taxonomyAuditLogs, {
      query: topicId ? { topic_id: topicId } : undefined,
    }),

  listTaxonomyVersions: () =>
    request(ENDPOINTS.community.taxonomyVersions),

  createTaxonomySnapshot: (summary) =>
    request(ENDPOINTS.community.createTaxonomySnapshot, {
      data: { summary },
    }),

  restoreTaxonomyVersion: (version) =>
    request(ENDPOINTS.community.restoreTaxonomyVersion, {
      params: { version },
    }),

  // ── Topic Semantic Relationships ────────────────────────────────────
  listTopicRelationships: (topicId) =>
    request(ENDPOINTS.community.topicRelationships, {
      params: { topicId },
    }),

  addTopicRelationship: (topicId, data) =>
    request(ENDPOINTS.community.addTopicRelationship, {
      params: { topicId },
      data,
    }),

  removeTopicRelationship: (relId) =>
    request(ENDPOINTS.community.removeTopicRelationship, {
      params: { relId },
    }),

  // ── Bulk Import / Export & Coverage ─────────────────────────────────
  exportTaxonomy: () =>
    request(ENDPOINTS.community.exportTaxonomy),

  importTaxonomy: (payload) =>
    request(ENDPOINTS.community.importTaxonomy, { data: payload }),

  getTaxonomyCoverageReport: () =>
    request(ENDPOINTS.community.taxonomyCoverage),

  // ── Universal Health Search Admin Analytics & Synonyms ───────────────
  getSearchAnalytics: () =>
    request(ENDPOINTS.community.searchAnalytics),

  getMedicalSynonyms: () =>
    request(ENDPOINTS.community.searchSynonyms),

  getPopularSearchPresets: () =>
    request(ENDPOINTS.community.searchPopularPresets),

  savePopularSearchPreset: (payload) =>
    request(ENDPOINTS.community.savePopularPreset, { data: payload }),

  deletePopularSearchPreset: (presetId) =>
    request(ENDPOINTS.community.deletePopularPreset, { params: { presetId } }),
};

export default communityApi;
