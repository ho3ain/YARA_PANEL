import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

export const listDataSharingAudit = (query) =>
  request(ENDPOINTS.dataSharing.adminAudit, { query }).then((r) => r.data);

export const getCaseDataSharingState = (caseId) =>
  request(ENDPOINTS.dataSharing.caseState, { params: { case_id: caseId } }).then((r) => r.data);

export const getCaseIntakeSummary = (caseId) =>
  request(ENDPOINTS.dataSharing.caseIntakeSummary, { params: { case_id: caseId } }).then((r) => r.data);

export const createCaseDataAccessRequest = (caseId, data) =>
  request(ENDPOINTS.dataSharing.createRequest, { params: { case_id: caseId }, data }).then((r) => r.data);

export const readCaseSharedClinicalData = (caseId, dataType) =>
  request(ENDPOINTS.dataSharing.readSharedData, {
    params: { case_id: caseId, data_type: dataType },
  }).then((r) => r.data);

export const getCaseSharedAttachmentSignedUrl = (caseId, attachmentId) =>
  request(ENDPOINTS.dataSharing.sharedAttachmentSignedUrl, {
    params: { case_id: caseId, attachment_id: attachmentId },
  }).then((r) => r.data);

export const downloadCaseSharedAttachment = async (caseId, attachmentId) => {
  const signed = await getCaseSharedAttachmentSignedUrl(caseId, attachmentId);
  const queryStart = String(signed?.url || "").indexOf("?");
  const params = new URLSearchParams(queryStart >= 0 ? signed.url.slice(queryStart + 1) : "");
  const token = params.get("token");
  if (!token) {
    throw new Error("SIGNED_DOWNLOAD_TOKEN_MISSING");
  }
  const res = await request(ENDPOINTS.dataSharing.sharedAttachmentContent, {
    params: { case_id: caseId, attachment_id: attachmentId },
    query: { token },
    responseType: "blob",
  });
  return {
    blob: res.data,
    mimeType: res.headers?.["content-type"] || "application/octet-stream",
    expiresAt: signed.expires_at,
  };
};
