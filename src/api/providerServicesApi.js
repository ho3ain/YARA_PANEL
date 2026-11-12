import { request } from "./http";
import { ENDPOINTS } from "./endpoints";
export const listProviderRequirements = () => request(ENDPOINTS.providerServices.requirements).then(r => r.data);
export const readProviderRequirement = id => request(ENDPOINTS.providerServices.requirement, { params: { id } }).then(r => r.data);
export const saveProviderRequirement = (id, data) => id
  ? request(ENDPOINTS.providerServices.updateRequirement, { params: { id }, data }).then(r => r.data)
  : request(ENDPOINTS.providerServices.createRequirement, { data }).then(r => r.data);
export const listProviderAuthorizations = id => request(ENDPOINTS.providerServices.authorizations, { params: { id } }).then(r => r.data);
export const saveProviderAuthorization = (id, data) => request(ENDPOINTS.providerServices.saveAuthorization, { params: { id }, data }).then(r => r.data);
export const listProviderServiceTypes = () => request(ENDPOINTS.providerServices.serviceTypes).then(r => r.data);
