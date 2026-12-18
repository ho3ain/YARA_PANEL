import { http } from "./http";

export async function listProfessions() {
  return http.get("/provider/governance/professions");
}

export async function listInterventions() {
  return http.get("/service-ecosystem/interventions");
}

export async function upsertIntervention(payload) {
  return http.post("/service-ecosystem/interventions", payload);
}

export async function listServiceInterventions(serviceTypeId) {
  return http.get(`/service-ecosystem/services/${serviceTypeId}/interventions`);
}

export async function linkServiceIntervention(payload) {
  return http.post("/service-ecosystem/services/interventions/link", payload);
}

export async function unlinkServiceIntervention(serviceTypeId, interventionId) {
  return http.delete(`/service-ecosystem/services/${serviceTypeId}/interventions/${interventionId}`);
}

export async function listServiceDeliveryModes(serviceTypeId) {
  return http.get(`/service-ecosystem/services/${serviceTypeId}/delivery-modes`);
}

export async function upsertServiceDeliveryMode(payload) {
  return http.post("/service-ecosystem/services/delivery-modes", payload);
}

export async function listServiceTopics(serviceTypeId) {
  return http.get(`/service-ecosystem/services/${serviceTypeId}/topics`);
}

export async function linkServiceTopic(payload) {
  return http.post("/service-ecosystem/services/topics/link", payload);
}

export async function unlinkServiceTopic(serviceTypeId, topicCode) {
  return http.delete(`/service-ecosystem/services/${serviceTypeId}/topics/${topicCode}`);
}

export async function getServiceFullEcosystem(serviceTypeId) {
  return http.get(`/service-ecosystem/services/${serviceTypeId}/full-summary`);
}

export async function verifyProviderLicense(licenseId, payload) {
  return http.patch(`/provider/governance/licenses/${licenseId}/verify`, payload);
}

export async function verifyProviderQualification(qualificationId, payload) {
  return http.patch(`/provider/governance/qualifications/${qualificationId}/verify`, payload);
}

export async function authorizeProviderScope(payload) {
  return http.post("/provider/governance/scopes/authorize", payload);
}

export async function getProviderCredentials(userId) {
  return http.get(`/provider/governance/providers/${userId}/credentials`);
}
