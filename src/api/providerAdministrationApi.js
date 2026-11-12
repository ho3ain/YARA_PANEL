import { request } from "./http";
import { ENDPOINTS } from "./endpoints";
export const listDelegatedProviderRoles = () => request(ENDPOINTS.providerAdministration.roles).then(r => r.data);
export const readDelegatedProviderRole = id => request(ENDPOINTS.providerAdministration.role, { params: { id } }).then(r => r.data);
export const saveDelegatedProviderRole = (id, data) => id ? request(ENDPOINTS.providerAdministration.updateRole, { params: { id }, data }).then(r => r.data) : request(ENDPOINTS.providerAdministration.createRole, { data }).then(r => r.data);
export const assignDelegatedProviderRole = (id, data) => request(ENDPOINTS.providerAdministration.assign, { params: { id }, data }).then(r => r.data);
export const getProfessionalActivity = id => request(ENDPOINTS.providerAdministration.activity, { params: { id } }).then(r => r.data);
export const changeProfessionalActivity = (id, data) => request(ENDPOINTS.providerAdministration.changeActivity, { params: { id }, data }).then(r => r.data);
