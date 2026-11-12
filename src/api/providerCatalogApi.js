import { request } from "./http";
import { ENDPOINTS } from "./endpoints";
export const listProviderCatalog = (page = 1) => request(ENDPOINTS.providerCatalog.list, { query: { page } }).then((r) => r.data);
export const readProviderCatalog = (id) => request(ENDPOINTS.providerCatalog.detail, { params: { id } }).then((r) => r.data);
export const createProviderCatalog = (data) => request(ENDPOINTS.providerCatalog.create, { data }).then((r) => r.data);
export const updateProviderCatalog = (id, data) => request(ENDPOINTS.providerCatalog.update, { params: { id }, data }).then((r) => r.data);
