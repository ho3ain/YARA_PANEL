import api from "./axios";

export const listMedications = (params) => {
  return api.get("/medication/catalog", { params });
};

export const getMedication = (id) => {
  return api.get(`/medication/catalog/${id}`);
};

export const createMedication = (data) => {
  return api.post("/medication/catalog", data);
};

export const updateMedication = (id, data) => {
  return api.patch(`/medication/catalog/${id}`, data);
};

export const deleteMedication = (id) => {
  return api.delete(`/medication/catalog/${id}`);
};

export const checkDrugInteractions = (medicationId) => {
  return api.get(`/medications/my/interactions/${medicationId}`);
};