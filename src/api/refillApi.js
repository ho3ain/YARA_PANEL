import api from "./axios";

/* GET /prescriptions/pharmacist/refills */
export const getRefillRequests = (status) => {
  return api.get("/prescriptions/pharmacist/refills", {
    params: { status },
  });
};

/* POST /prescriptions/pharmacist/refills/:id/approve */
export const approveRefill = (id, note) => {
  return api.post(`/prescriptions/pharmacist/refills/${id}/approve`, {
    note,
  });
};

/* POST /prescriptions/pharmacist/refills/:id/reject */
export const rejectRefill = (id, note) => {
  return api.post(`/prescriptions/pharmacist/refills/${id}/reject`, {
    note,
  });
};

/* POST /prescriptions/pharmacist/refills/:id/fulfill */
export const fulfillRefill = (id, note) => {
  return api.post(`/prescriptions/pharmacist/refills/${id}/fulfill`, {
    note,
  });
};
