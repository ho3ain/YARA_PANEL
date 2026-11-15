import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

export const consultationApi = {
  // Clinical Records
  createClinicalRecord: (data) =>
    request(ENDPOINTS.consultation.createClinicalRecord, { data }).then((r) => r.data.data),

  getClinicalRecord: (recordId) =>
    request(ENDPOINTS.consultation.clinicalRecordDetail, { params: { recordId } }).then((r) => r.data.data),

  listClinicalRecordVersions: (recordId) =>
    request(ENDPOINTS.consultation.clinicalRecordVersions, { params: { recordId } }).then((r) => r.data.data),

  updateClinicalRecord: (recordId, data) =>
    request(ENDPOINTS.consultation.updateClinicalRecord, { params: { recordId }, data }).then((r) => r.data.data),

  finalizeClinicalRecord: (recordId) =>
    request(ENDPOINTS.consultation.finalizeClinicalRecord, { params: { recordId } }).then((r) => r.data.data),

  amendClinicalRecord: (recordId, data) =>
    request(ENDPOINTS.consultation.amendClinicalRecord, { params: { recordId }, data }).then((r) => r.data.data),

  // Clinical Findings
  createFinding: (recordId, data) =>
    request(ENDPOINTS.consultation.createFinding, { params: { recordId }, data }).then((r) => r.data.data),

  // Care Plans
  createCarePlanItem: (recordId, data) =>
    request(ENDPOINTS.consultation.carePlanItems, { params: { recordId }, data }).then((r) => r.data.data),

  // Communication
  sendMessage: (conversationId, data) =>
    request(ENDPOINTS.consultation.sendMessage, { params: { conversationId }, data }).then((r) => r.data.data),

  closeConversation: (conversationId, reason) =>
    request(ENDPOINTS.consultation.closeConversation, { params: { conversationId }, data: { reason } }).then((r) => r.data.data),

  markDelivered: (messageId, conversationId) =>
    request(ENDPOINTS.consultation.markDelivered, { params: { messageId }, data: { conversation_id: conversationId } }).then((r) => r.data.data),

  markRead: (messageId) =>
    request(ENDPOINTS.consultation.markRead, { params: { messageId } }).then((r) => r.data.data),

  // Call Sessions
  createCall: (data) =>
    request(ENDPOINTS.consultation.createCall, { data }).then((r) => r.data.data),

  transitionCall: (callId, data) =>
    request(ENDPOINTS.consultation.transitionCall, { params: { callId }, data }).then((r) => r.data.data),

  // Referrals
  createReferral: (data) =>
    request(ENDPOINTS.consultation.createReferral, { data }).then((r) => r.data.data),

  transitionReferral: (referralId, data) =>
    request(ENDPOINTS.consultation.transitionReferral, { params: { referralId }, data }).then((r) => r.data.data),

  // Follow-ups
  createFollowUp: (data) =>
    request(ENDPOINTS.consultation.createFollowUp, { data }).then((r) => r.data.data),

  transitionFollowUp: (followUpId, data) =>
    request(ENDPOINTS.consultation.transitionFollowUp, { params: { followUpId }, data }).then((r) => r.data.data),

  // Consent
  createConsent: (data) =>
    request(ENDPOINTS.consultation.createConsent, { data }).then((r) => r.data.data),

  revokeConsent: (consentId) =>
    request(ENDPOINTS.consultation.revokeConsent, { params: { consentId } }).then((r) => r.data.data),

  // Session Lifecycle
  startSession: (serviceCaseId) =>
    request(ENDPOINTS.consultation.startSession, { params: { serviceCaseId } }).then((r) => r.data.data),

  endSession: (serviceCaseId, reason) =>
    request(ENDPOINTS.consultation.endSession, { params: { serviceCaseId }, data: { reason } }).then((r) => r.data.data),

  getSession: (serviceCaseId) =>
    request(ENDPOINTS.consultation.sessionDetail, { params: { serviceCaseId } }).then((r) => r.data.data),

  // Attachments
  uploadAttachment: (data) =>
    request(ENDPOINTS.consultation.uploadAttachment, { data }).then((r) => r.data.data),

  getSignedUrl: (attachmentId) =>
    request(ENDPOINTS.consultation.getSignedUrl, { params: { attachmentId } }).then((r) => r.data.data),

  listAttachments: (caseId) =>
    request(ENDPOINTS.consultation.listAttachments, { params: { caseId } }).then((r) => r.data.data),

  // Attendance, Delay & Recovery
  recordAttendance: (serviceCaseId, data) =>
    request(ENDPOINTS.consultation.recordAttendance, { params: { serviceCaseId }, data }).then((r) => r.data.data),

  recordDelay: (serviceCaseId, data) =>
    request(ENDPOINTS.consultation.recordDelay, { params: { serviceCaseId }, data }).then((r) => r.data.data),

  recordInterruption: (serviceCaseId, data) =>
    request(ENDPOINTS.consultation.recordInterruption, { params: { serviceCaseId }, data }).then((r) => r.data.data),

  recordRecovery: (serviceCaseId, data) =>
    request(ENDPOINTS.consultation.recordRecovery, { params: { serviceCaseId }, data }).then((r) => r.data.data),

  // Care Journey
  getJourney: (patientUserId) =>
    request(ENDPOINTS.consultation.getJourney, { params: { patientUserId } }).then((r) => r.data.data),

  createJourney: (data) =>
    request(ENDPOINTS.consultation.createJourney, { data }).then((r) => r.data.data),
};

export default consultationApi;
