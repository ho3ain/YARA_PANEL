import api from "./axios";

/*
================================
PHARMACIST APIs
================================
*/

export const createPrescription = (data) => {
  return api.post("/prescriptions/pharmacist", data);
};

export const searchPharmacistPrescriptions = (params) => {
  return api.get("/prescriptions/pharmacist/search", {
    params,
  });
};

export const detectRefillNeeds = (data) => {
  return api.post("/prescriptions/pharmacist/refill/detect", data);
};

/*
================================
REFILL APIs
================================
*/

export const getRefillRequests = (status) => {
  return api.get("/prescriptions/pharmacist/refills", {
    params: { status },
  });
};

export const approveRefill = (id, note) => {
  return api.post(`/prescriptions/pharmacist/refills/${id}/approve`, {
    note,
  });
};

export const rejectRefill = (id, note) => {
  return api.post(`/prescriptions/pharmacist/refills/${id}/reject`, {
    note,
  });
};

export const fulfillRefill = (id, note) => {
  return api.post(`/prescriptions/pharmacist/refills/${id}/fulfill`, {
    note,
  });
};

/*
================================
PATIENT APIs
================================
*/

export const getMyPrescriptions = () => {
  return api.get("/prescriptions/patient/my");
};

export const getPatientPrescription = (id) => {
  return api.get(`/prescriptions/patient/${id}`);
};

export const acceptPrescription = (id) => {
  return api.post(`/prescriptions/patient/${id}/accept`);
};
