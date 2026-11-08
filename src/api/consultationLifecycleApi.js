/**
 * Consolidated consultation lifecycle — PANEL operations API.
 *
 * Every path comes from ENDPOINTS and is validated against the committed
 * backend OpenAPI snapshot. No simulated success: mutations return the real
 * server response and the page invalidates the real read queries.
 */

import { request, serializeQuery } from "./http";
import { ENDPOINTS } from "./endpoints";

const { consultationLifecycle: E } = ENDPOINTS;

export function patientLifecyclePolicy() {
  return request(E.patientPolicy).then((r) => r.data);
}

export function providerLifecyclePolicy() {
  return request(E.providerPolicy).then((r) => r.data);
}

export function adminLifecyclePolicy() {
  return request(E.adminPolicy).then((r) => r.data);
}

export function providerLifecycleQueue(status) {
  return request(E.providerQueue, {
    query: status ? { status } : undefined,
    paramsSerializer: serializeQuery,
  }).then((r) => r.data);
}

export function startLifecycleChat(caseId) {
  return request(E.providerStartChat, { params: { caseId } }).then((r) => r.data);
}

export function requestLifecycleEnd(caseId, body) {
  return request(E.providerEndRequest, { params: { caseId }, data: body }).then((r) => r.data);
}

export function providerLifecycleReport(caseId, body) {
  return request(E.providerReport, { params: { caseId }, data: body }).then((r) => r.data);
}

export function adminLifecycleEndRequests() {
  return request(E.adminEndRequests).then((r) => r.data);
}

export function adminEndReasonReport(filters = {}) {
  return request(E.adminEndReasonReport, {
    query: filters,
    paramsSerializer: serializeQuery,
  }).then((r) => r.data);
}

export function adminLifecycleAppeals() {
  return request(E.adminAppeals).then((r) => r.data);
}

export function reviewLifecycleAppeal(appealId, body) {
  return request(E.adminReviewAppeal, { params: { appealId }, data: body }).then((r) => r.data);
}

export function adminLifecycleSurveys() {
  return request(E.adminSurveys).then((r) => r.data);
}

export function adminLifecycleReports() {
  return request(E.adminReports).then((r) => r.data);
}

export function resolveLifecycleReport(reportId, body) {
  return request(E.adminResolveReport, { params: { reportId }, data: body }).then((r) => r.data);
}

export function adminLifecycleFinancialReport() {
  return request(E.adminFinancialReport).then((r) => r.data);
}

export function adminLifecycleSettlements() {
  return request(E.adminSettlements).then((r) => r.data);
}

export function confirmLifecycleSettlement(body) {
  return request(E.adminConfirmSettlement, { data: body }).then((r) => r.data);
}

export function runLifecycleSweep() {
  return request(E.adminSweep).then((r) => r.data);
}

/** Launch-readiness: capability-checked, atomic provider acceptance. */
export function acceptLifecycleCase(caseId) {
  return request(E.providerAccept, { params: { caseId } }).then((r) => r.data);
}
