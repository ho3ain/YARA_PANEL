import api from './client';

export const consultationApi = {
  // Clinical Records
  createClinicalRecord: (data) =>
    api.post('/consultation/clinical-records', data).then((r) => r.data.data),

  getClinicalRecord: (recordId) =>
    api.get(`/consultation/clinical-records/${recordId}`).then((r) => r.data.data),

  listClinicalRecordVersions: (recordId) =>
    api.get(`/consultation/clinical-records/${recordId}/versions`).then((r) => r.data.data),

  updateClinicalRecord: (recordId, data) =>
    api.post(`/consultation/clinical-records/${recordId}/update`, data).then((r) => r.data.data),

  finalizeClinicalRecord: (recordId) =>
    api.post(`/consultation/clinical-records/${recordId}/finalize`).then((r) => r.data.data),

  amendClinicalRecord: (recordId, data) =>
    api.post(`/consultation/clinical-records/${recordId}/amend`, data).then((r) => r.data.data),

  // Clinical Findings
  createFinding: (recordId, data) =>
    api.post(`/consultation/clinical-records/${recordId}/findings`, data).then((r) => r.data.data),

  listFindings: (recordId) =>
    api.get(`/consultation/clinical-records/${recordId}/findings`).then((r) => r.data.data),

  // Care Plans
  createCarePlanItem: (recordId, data) =>
    api.post(`/consultation/clinical-records/${recordId}/care-plans`, data).then((r) => r.data.data),

  listCarePlanItems: (recordId) =>
    api.get(`/consultation/clinical-records/${recordId}/care-plans`).then((r) => r.data.data),

  // Communication
  sendMessage: (conversationId, data) =>
    api.post(`/consultation/conversations/${conversationId}/messages`, data).then((r) => r.data.data),

  listMessages: (conversationId) =>
    api.get(`/consultation/conversations/${conversationId}/messages`).then((r) => r.data.data),

  closeConversation: (conversationId, reason) =>
    api.post(`/consultation/conversations/${conversationId}/close`, { reason }).then((r) => r.data.data),

  markDelivered: (messageId, conversationId) =>
    api.post(`/consultation/messages/${messageId}/delivered`, { conversation_id: conversationId }).then((r) => r.data.data),

  markRead: (messageId) =>
    api.post(`/consultation/messages/${messageId}/read`).then((r) => r.data.data),

  // Call Sessions
  createCall: (data) =>
    api.post('/consultation/calls', data).then((r) => r.data.data),

  transitionCall: (callId, data) =>
    api.post(`/consultation/calls/${callId}/transition`, data).then((r) => r.data.data),

  // Referrals
  createReferral: (data) =>
    api.post('/consultation/referrals', data).then((r) => r.data.data),

  transitionReferral: (referralId, data) =>
    api.post(`/consultation/referrals/${referralId}/transition`, data).then((r) => r.data.data),

  // Follow-ups
  createFollowUp: (data) =>
    api.post('/consultation/follow-ups', data).then((r) => r.data.data),

  transitionFollowUp: (followUpId, data) =>
    api.post(`/consultation/follow-ups/${followUpId}/transition`, data).then((r) => r.data.data),

  // Consent
  createConsent: (data) =>
    api.post('/consultation/consents', data).then((r) => r.data.data),

  revokeConsent: (consentId) =>
    api.post(`/consultation/consents/${consentId}/revoke`).then((r) => r.data.data),

  // Session Lifecycle
  startSession: (serviceCaseId) =>
    api.post(`/consultation/sessions/${serviceCaseId}/start`).then((r) => r.data.data),

  endSession: (serviceCaseId, reason) =>
    api.post(`/consultation/sessions/${serviceCaseId}/end`, { reason }).then((r) => r.data.data),

  getSession: (serviceCaseId) =>
    api.get(`/consultation/sessions/${serviceCaseId}`).then((r) => r.data.data),

  // Attachments
  uploadAttachment: (data) =>
    api.post('/consultation/attachments/upload', data).then((r) => r.data.data),

  getSignedUrl: (attachmentId) =>
    api.get(`/consultation/attachments/${attachmentId}/signed-url`).then((r) => r.data.data),

  listAttachments: (caseId) =>
    api.get(`/consultation/attachments/case/${caseId}`).then((r) => r.data.data),

  // No-show, Delay & Recovery
  recordAttendance: (serviceCaseId, data) =>
    api.post(`/consultation/sessions/${serviceCaseId}/attendance`, data).then((r) => r.data.data),

  recordDelay: (serviceCaseId, data) =>
    api.post(`/consultation/sessions/${serviceCaseId}/delay`, data).then((r) => r.data.data),

  recordInterruption: (serviceCaseId, data) =>
    api.post(`/consultation/sessions/${serviceCaseId}/interruption`, data).then((r) => r.data.data),

  recordRecovery: (serviceCaseId, data) =>
    api.post(`/consultation/sessions/${serviceCaseId}/recovery`, data).then((r) => r.data.data),

  // Care Journey
  getJourney: (patientUserId) =>
    api.get(`/consultation/journeys/${patientUserId}`).then((r) => r.data.data),

  createJourney: (data) =>
    api.post('/consultation/journeys', data).then((r) => r.data.data),
};
