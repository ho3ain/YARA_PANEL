import api from "./axios";

export const login = (data) => {
  return api.post("/auth/login", data);
};

export const registerPharmacist = (data) => {
  return api.post("/auth/register/pharmacist", data);
};

export const registerPatient = (data) => {
  return api.post("/auth/register/patient", data);
};

export const getMe = () => {
  return api.post("/auth/me");
};

export const refreshToken = (data) => {
  return api.post("/auth/refresh", data);
};
