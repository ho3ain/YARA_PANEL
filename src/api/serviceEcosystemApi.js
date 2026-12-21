import api from "./client";

export async function listProfessions() {
  return api.get("/provider/governance/professions");
}

export async function listInterventions() {
  return api.get("/service-ecosystem/interventions");
}

export async function upsertIntervention(payload) {
  return api.post("/service-ecosystem/interventions", payload);
}

export async function listServiceInterventions(serviceTypeId) {
  return api.get(`/service-ecosystem/services/${serviceTypeId}/interventions`);
}

export async function linkServiceIntervention(payload) {
  return api.post("/service-ecosystem/services/interventions/link", payload);
}

export async function unlinkServiceIntervention(serviceTypeId, interventionId) {
  return api.delete(`/service-ecosystem/services/${serviceTypeId}/interventions/${interventionId}`);
}

export async function listServiceDeliveryModes(serviceTypeId) {
  return api.get(`/service-ecosystem/services/${serviceTypeId}/delivery-modes`);
}

export async function upsertServiceDeliveryMode(payload) {
  return api.post("/service-ecosystem/services/delivery-modes", payload);
}

export async function listServiceTopics(serviceTypeId) {
  return api.get(`/service-ecosystem/services/${serviceTypeId}/topics`);
}

export async function linkServiceTopic(payload) {
  return api.post("/service-ecosystem/services/topics/link", payload);
}

export async function unlinkServiceTopic(serviceTypeId, topicCode) {
  return api.delete(`/service-ecosystem/services/${serviceTypeId}/topics/${topicCode}`);
}

export async function getServiceFullEcosystem(serviceTypeId) {
  return api.get(`/service-ecosystem/services/${serviceTypeId}/full-summary`);
}

export async function verifyProviderLicense(licenseId, payload) {
  return api.patch(`/provider/governance/licenses/${licenseId}/verify`, payload);
}

export async function verifyProviderQualification(qualificationId, payload) {
  return api.patch(`/provider/governance/qualifications/${qualificationId}/verify`, payload);
}

export async function authorizeProviderScope(payload) {
  return api.post("/provider/governance/scopes/authorize", payload);
}

export async function getProviderCredentials(userId) {
  return api.get(`/provider/governance/providers/${userId}/credentials`);
}
