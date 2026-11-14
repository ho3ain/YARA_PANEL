import { ENDPOINTS } from "./endpoints";
import { request } from "./http";

const unwrap = (res) => res?.data ?? res;

export const safetyApi = {
  getPreIntakeGuidance: () => request(ENDPOINTS.safety.preIntakeGuidance).then(unwrap),
  getPolicy: () => request(ENDPOINTS.safety.policy).then(unwrap),
  listPolicyHistory: () => request(ENDPOINTS.safety.policyHistory).then(unwrap),
  updatePolicy: (data) => request(ENDPOINTS.safety.updatePolicy, { data }).then(unwrap),

  listProtocols: (query) => request(ENDPOINTS.safety.protocols, { query }).then(unwrap),
  createProtocol: (data) => request(ENDPOINTS.safety.createProtocol, { data }).then(unwrap),
  updateProtocol: (protocolId, data) =>
    request(ENDPOINTS.safety.updateProtocol, { params: { protocolId }, data }).then(unwrap),
  submitProtocol: (protocolId) =>
    request(ENDPOINTS.safety.submitProtocol, { params: { protocolId } }).then(unwrap),
  claimProtocolReview: (protocolId) =>
    request(ENDPOINTS.safety.claimProtocolReview, { params: { protocolId } }).then(unwrap),
  decideProtocolReview: (protocolId, data) =>
    request(ENDPOINTS.safety.decideProtocolReview, { params: { protocolId }, data }).then(unwrap),
  publishProtocol: (protocolId) =>
    request(ENDPOINTS.safety.publishProtocol, { params: { protocolId } }).then(unwrap),

  listRules: (query) => request(ENDPOINTS.safety.rules, { query }).then(unwrap),
  createRule: (data) => request(ENDPOINTS.safety.createRule, { data }).then(unwrap),
  updateRule: (ruleId, data) =>
    request(ENDPOINTS.safety.updateRule, { params: { ruleId }, data }).then(unwrap),
  submitRule: (ruleId) =>
    request(ENDPOINTS.safety.submitRule, { params: { ruleId } }).then(unwrap),
  claimRuleReview: (ruleId) =>
    request(ENDPOINTS.safety.claimRuleReview, { params: { ruleId } }).then(unwrap),
  decideRuleReview: (ruleId, data) =>
    request(ENDPOINTS.safety.decideRuleReview, { params: { ruleId }, data }).then(unwrap),
  publishRule: (ruleId) =>
    request(ENDPOINTS.safety.publishRule, { params: { ruleId } }).then(unwrap),
  suspendRule: (ruleId, reason) =>
    request(ENDPOINTS.safety.suspendRule, { params: { ruleId }, data: { reason } }).then(unwrap),
  validateRule: (data) =>
    request(ENDPOINTS.safety.validateRule, { data }).then(unwrap),
  validateProtocol: (data) =>
    request(ENDPOINTS.safety.validateProtocol, { data }).then(unwrap),
  deprecateProtocol: (protocolId, reason) =>
    request(ENDPOINTS.safety.deprecateProtocol, {
      params: { protocolId },
      data: { reason },
    }).then(unwrap),
  archiveProtocol: (protocolId, reason) =>
    request(ENDPOINTS.safety.archiveProtocol, {
      params: { protocolId },
      data: { reason },
    }).then(unwrap),
  deprecateRule: (ruleId, reason) =>
    request(ENDPOINTS.safety.deprecateRule, {
      params: { ruleId },
      data: { reason },
    }).then(unwrap),
  archiveRule: (ruleId, reason) =>
    request(ENDPOINTS.safety.archiveRule, {
      params: { ruleId },
      data: { reason },
    }).then(unwrap),
  listOverdueEscalations: () =>
    request(ENDPOINTS.safety.overdueEscalations).then(unwrap),
  listReviewDueGovernance: () =>
    request(ENDPOINTS.safety.reviewDueGovernance).then(unwrap),

  listEscalations: (query) => request(ENDPOINTS.safety.escalations, { query }).then(unwrap),
  claimEscalation: (escalationId) =>
    request(ENDPOINTS.safety.claimEscalation, { params: { escalationId } }).then(unwrap),
  resolveEscalation: (escalationId, data) =>
    request(ENDPOINTS.safety.resolveEscalation, { params: { escalationId }, data }).then(unwrap),

  listIncidents: () => request(ENDPOINTS.safety.incidents).then(unwrap),
  createIncident: (data) => request(ENDPOINTS.safety.createIncident, { data }).then(unwrap),
  reportSafetyComplaint: (data) =>
    request(ENDPOINTS.safety.reportComplaint, { data }).then(unwrap),
  updateIncident: (incidentId, data) =>
    request(ENDPOINTS.safety.updateIncident, { params: { incidentId }, data }).then(unwrap),

  reportInSessionDeterioration: (serviceCaseId, data) =>
    request(ENDPOINTS.safety.reportInSessionDeterioration, {
      params: { serviceCaseId },
      data,
    }).then(unwrap),
  createFollowup: (serviceCaseId, data) =>
    request(ENDPOINTS.safety.createFollowup, {
      params: { serviceCaseId },
      data,
    }).then(unwrap),
  listSessionFollowups: (serviceCaseId) =>
    request(ENDPOINTS.safety.listSessionFollowups, {
      params: { serviceCaseId },
    }).then(unwrap),
  listFollowups: () => request(ENDPOINTS.safety.listFollowups).then(unwrap),
  respondFollowup: (followupId, data) =>
    request(ENDPOINTS.safety.respondFollowup, {
      params: { followupId },
      data,
    }).then(unwrap),

  listGovernanceEvents: () => request(ENDPOINTS.safety.governanceEvents).then(unwrap),
};

export const careMatchingApi = {
  listPolicies: () => request(ENDPOINTS.careMatching.policies).then(unwrap),
  updatePolicy: (data) => request(ENDPOINTS.careMatching.updatePolicy, { data }).then(unwrap),

  listCareRequests: () => request(ENDPOINTS.careMatching.careRequests).then(unwrap),
  listActiveRequests: () =>
    request(ENDPOINTS.careMatching.listActiveRequests).then(unwrap),
  getCareRequest: (careRequestId) =>
    request(ENDPOINTS.careMatching.careRequestDetail, { params: { careRequestId } }).then(unwrap),
  getOpsTrace: (careRequestId) =>
    request(ENDPOINTS.careMatching.opsTrace, { params: { careRequestId } }).then(unwrap),
  sweepExpiredOffers: () => request(ENDPOINTS.careMatching.sweepExpiredOffers).then(unwrap),
  listOutbox: (query) => request(ENDPOINTS.careMatching.listOutbox, { query }).then(unwrap),
  dispatchOutbox: () => request(ENDPOINTS.careMatching.dispatchOutbox).then(unwrap),

  getProviderEligibility: () => request(ENDPOINTS.careMatching.providerEligibility).then(unwrap),
  getProviderProfile: () => request(ENDPOINTS.careMatching.providerProfile).then(unwrap),
  upsertProviderProfile: (data) =>
    request(ENDPOINTS.careMatching.upsertProviderProfile, { data }).then(unwrap),
  replaceProviderWindows: (data) =>
    request(ENDPOINTS.careMatching.replaceProviderWindows, { data }).then(unwrap),
  createProviderSlots: (data) =>
    request(ENDPOINTS.careMatching.createProviderSlots, { data }).then(unwrap),
  deleteProviderSlot: (slotId) =>
    request(ENDPOINTS.careMatching.deleteProviderSlot, { params: { slotId } }).then(unwrap),
  listProviderOffers: () => request(ENDPOINTS.careMatching.providerOffers).then(unwrap),
  respondProviderOffer: (offerId, data) =>
    request(ENDPOINTS.careMatching.respondProviderOffer, { params: { offerId }, data }).then(unwrap),
  listProviderAssignments: () => request(ENDPOINTS.careMatching.providerAssignments).then(unwrap),
  startCareSession: (assignmentId, data) =>
    request(ENDPOINTS.careMatching.startCareSession, { params: { assignmentId }, data }).then(unwrap),
};
