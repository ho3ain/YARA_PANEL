/** Launch-readiness Operations Center API — real backend paths only. */
import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

function idempotencyKey() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `ops-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

const mutating = (data) => ({
  data,
  headers: { "Idempotency-Key": idempotencyKey() },
});

const { consultationOperations: E, consultationLifecycle: L } = ENDPOINTS;

export function operationsHealth() {
  return request(E.health).then((r) => r.data);
}
export function operationsIntegrations() {
  return request(E.integrations).then((r) => r.data);
}
export function operationsCatalog() {
  return request(E.catalog).then((r) => r.data);
}
export function approveCatalogItem(body) {
  return request(E.approveCatalog, mutating(body)).then((r) => r.data);
}
export function pendingLifecycleNotices() {
  return request(E.pendingNotices).then((r) => r.data);
}
export function notificationTemplates() {
  return request(E.notificationTemplates).then((r) => r.data);
}
export function createNotificationTemplate(body) {
  return request(E.createNotificationTemplate, mutating(body)).then((r) => r.data);
}
export function approveNotificationTemplate(templateId, body) {
  return request(E.approveNotificationTemplate, {
    params: { templateId },
    ...mutating(body),
  }).then((r) => r.data);
}
export function dispatchLifecycleNotifications() {
  return request(E.dispatchNotifications, mutating({})).then((r) => r.data);
}
export function backupDrills() {
  return request(E.backupDrills).then((r) => r.data);
}
export function recordBackupDrill(body) {
  return request(E.recordBackupDrill, mutating(body)).then((r) => r.data);
}
export function walletHolds() {
  return request(E.walletHolds).then((r) => r.data);
}
export function expireSubscriptions() {
  return request(E.expireSubscriptions, mutating({})).then((r) => r.data);
}
export function commercePolicies() {
  return request(E.commercePolicies).then((r) => r.data);
}
export function commercePlans() {
  return request(E.commercePlans).then((r) => r.data);
}
export function commerceIncidents() {
  return request(E.commerceIncidents).then((r) => r.data);
}
export function commerceSettlementRuns() {
  return request(E.commerceSettlementRuns).then((r) => r.data);
}
export function commerceOpsSummary() {
  return request(E.commerceOpsSummary).then((r) => r.data);
}
export function commerceAdminActionLogs() {
  return request(E.commerceAdminActionLogs).then((r) => r.data);
}
export function acceptLifecycleCase(caseId) {
  return request(L.providerAccept, { params: { caseId }, ...mutating({}) }).then((r) => r.data);
}
