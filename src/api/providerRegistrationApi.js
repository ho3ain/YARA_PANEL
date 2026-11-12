import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

const data = (promise) => promise.then((response) => response.data);

export const initializeProviderRegistration = () => data(request(ENDPOINTS.providerRegistration.initialize));
export const readProviderRegistration = () => data(request(ENDPOINTS.providerRegistration.me));
export const saveProviderRegistration = (version, draft) => data(request(ENDPOINTS.providerRegistration.save, { data: { expected_version: version, draft } }));
export const submitProviderRegistration = (version) => data(request(ENDPOINTS.providerRegistration.submit, { data: { expected_version: version } }));
export const uploadProviderDocument = (dimension, version, file) => {
  const form = new FormData();
  form.append("file", file);
  return data(request(ENDPOINTS.providerRegistration.upload, {
    params: { dimension },
    data: form,
    headers: { "If-Match": String(version) },
  }));
};
export const listActiveProviderCatalog = () => data(request(ENDPOINTS.providerRegistration.activeCatalog));
export const readPublicProfile = () => data(request(ENDPOINTS.providerPublicProfile.me));
export const savePublicProfile = (data) => request(ENDPOINTS.providerPublicProfile.save, { data }).then((response) => response.data);
export const readPublicProviderView = (id) => data(request(ENDPOINTS.providerPublicProfile.publicDetail, { params: { id } }));
