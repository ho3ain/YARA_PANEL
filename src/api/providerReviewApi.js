import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

export const getProviderReviewQueue = (page = 1, filters = {}) => {
  const query = Object.fromEntries(
    Object.entries({ page, ...filters }).filter(([, v]) => v !== "" && v != null),
  );
  return request(ENDPOINTS.providerReview.queue, { query }).then((r) => r.data);
};
export const getProviderReview = (id) =>
  request(ENDPOINTS.providerReview.detail, { params: { id } }).then((r) => r.data);
export const decideProviderReview = (id, data) =>
  request(ENDPOINTS.providerReview.decide, { params: { id }, data }).then((r) => r.data);
export const getPrivateProviderDocument = (id) =>
  request(ENDPOINTS.providerReview.document, { params: { id }, responseType: "blob" }).then((r) => r.data);

export const getProviderPolicies = () => request(ENDPOINTS.providerReview.policies).then((r) => r.data);
export const recordProviderPolicies = (data) => request(ENDPOINTS.providerReview.recordPolicies, { data }).then((r) => r.data);
export const setProviderClaimValidity = (id, data) => request(ENDPOINTS.providerReview.validity, { params: { id }, data }).then((r) => r.data);
