import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

/** GET /pharmacy/staff — canonical roster + pending invites (OPS-062) */
export const getPharmacyStaffRoster = () =>
  request(ENDPOINTS.pharmacyStaff.roster);

/** POST /pharmacy/staff/invite — role pharmacist|staff; plaintext token returned once */
export const invitePharmacyStaff = ({ email, role_in_org }) =>
  request(ENDPOINTS.pharmacyStaff.invite, { data: { email, role_in_org } });

/** POST /pharmacy/staff/invites/{inviteId}/revoke */
export const revokeStaffInvite = (inviteId) =>
  request(ENDPOINTS.pharmacyStaff.revokeInvite, { params: { inviteId } });

/** POST /pharmacy/staff/invites/accept — org comes from the invite; email must match */
export const acceptStaffInvite = ({ token }) =>
  request(ENDPOINTS.pharmacyStaff.acceptInvite, { data: { token } });

/** PATCH /pharmacy/staff/{memberId}/status — suspension is an immediate server-side cutoff */
export const setStaffMemberStatus = ({ memberId, status }) =>
  request(ENDPOINTS.pharmacyStaff.setStatus, {
    params: { memberId },
    data: { status },
  });

/** DELETE /pharmacy/staff/{memberId} */
export const removeStaffMember = ({ memberId }) =>
  request(ENDPOINTS.pharmacyStaff.remove, { params: { memberId } });
