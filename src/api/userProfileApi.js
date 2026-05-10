import api from "./axios";

export const getPharmacistProfile = () => {
  return api.get("/user-profile/pharmacist/me");
};

export const updatePharmacistProfile = (data) => {
  return api.patch("/user-profile/pharmacist/me", data);
};
