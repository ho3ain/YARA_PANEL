import { ENDPOINTS } from "./endpoints";
import { request } from "./http";


export async function listProfessions() {
  return request(ENDPOINTS.serviceEcosystem.professions);
}

export async function listInterventions() {
  return request(ENDPOINTS.serviceEcosystem.interventions);
}

export async function upsertIntervention(payload) {
  return request(ENDPOINTS.serviceEcosystem.upsertIntervention, { data: payload });
}

export async function listServiceInterventions(serviceTypeId) {
  return request(ENDPOINTS.serviceEcosystem.serviceInterventions, {
    params: { id: serviceTypeId },
  });
}

export async function linkServiceIntervention(payload) {
  return request(ENDPOINTS.serviceEcosystem.linkServiceIntervention, { data: payload });
}

export async function unlinkServiceIntervention(serviceTypeId, interventionId) {
  return request(ENDPOINTS.serviceEcosystem.unlinkServiceIntervention, {
    params: { serviceTypeId, interventionId },
  });
}

export async function listServiceDeliveryModes(serviceTypeId) {
  return request(ENDPOINTS.serviceEcosystem.serviceDeliveryModes, {
    params: { id: serviceTypeId },
  });
}

export async function upsertServiceDeliveryMode(payload) {
  return request(ENDPOINTS.serviceEcosystem.upsertServiceDeliveryMode, { data: payload });
}

export async function listServiceTopics(serviceTypeId) {
  return request(ENDPOINTS.serviceEcosystem.serviceTopics, {
    params: { id: serviceTypeId },
  });
}

export async function linkServiceTopic(payload) {
  return request(ENDPOINTS.serviceEcosystem.linkServiceTopic, { data: payload });
}

export async function unlinkServiceTopic(serviceTypeId, topicCode) {
  return request(ENDPOINTS.serviceEcosystem.unlinkServiceTopic, {
    params: { serviceTypeId, topicCode },
  });
}

export async function getServiceFullEcosystem(serviceTypeId) {
  return request(ENDPOINTS.serviceEcosystem.serviceFullEcosystem, {
    params: { id: serviceTypeId },
  });
}

export async function verifyProviderLicense(licenseId, payload) {
  return request(ENDPOINTS.serviceEcosystem.verifyProviderLicense, {
    params: { id: licenseId },
    data: payload,
  });
}

export async function verifyProviderQualification(qualificationId, payload) {
  return request(ENDPOINTS.serviceEcosystem.verifyProviderQualification, {
    params: { id: qualificationId },
    data: payload,
  });
}

export async function authorizeProviderScope(payload) {
  return request(ENDPOINTS.serviceEcosystem.authorizeProviderScope, { data: payload });
}

export async function getProviderCredentials(userId) {
  return request(ENDPOINTS.serviceEcosystem.providerCredentials, {
    params: { userId },
  });
}
