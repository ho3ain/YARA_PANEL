import { request } from "./http";
import { ENDPOINTS } from "./endpoints";
export const getMyPublicProfessional = () =>
  request(ENDPOINTS.professionalPublic.me).then((r) => r.data);
export const saveMyPublicProfessional = (data) =>
  request(ENDPOINTS.professionalPublic.save, { data }).then((r) => r.data);
export const uploadProfessionalImage = (slot, file, revision) => {
  const data = new FormData();
  data.append("file", file);
  // The browser/axios automatically generates the multipart boundary.
  return request(ENDPOINTS.professionalPublic.uploadMedia, {
    params: { slot },
    data,
    headers: { "If-Match": String(revision) },
  }).then((r) => r.data);
};
export const removeProfessionalImage = (slot, revision) =>
  request(ENDPOINTS.professionalPublic.removeMedia, {
    params: { slot },
    headers: { "If-Match": String(revision) },
  }).then((r) => r.data);
