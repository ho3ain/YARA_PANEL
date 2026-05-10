import api from "./axios";

export const createPharmacy = (data) => {
  return api.post("/pharmacy", data);
};

export const listPharmacies = (params) => {
  return api.get("/pharmacy", { params });
};

export const updatePharmacy = (pharmacyId, data) => {
  return api.patch(`/pharmacy/${pharmacyId}`, data);
};

export const createBranch = (data) => {
  return api.post("/pharmacy/branch", data);
};

export const listBranches = (pharmacyId) => {
  return api.get(`/pharmacy/branch/by-pharmacy/${pharmacyId}`);
};
