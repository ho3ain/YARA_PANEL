import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

/**
 * QUICK PRESCRIPTION — the pharmacist-owned productivity surface.
 *
 * Two collections, both scoped to the acting pharmacist by the server:
 *   - prescription templates: reusable medication-line sets that are COPIED
 *     into a new draft (§12). A template is never a prescription and editing
 *     one never touches submitted history (§17, §53).
 *   - favorite medications: an explicitly starred shortcut list (§19). It is
 *     never a recommendation and is never derived from patient data.
 *
 * Error codes the pages map to Persian (never rendered raw):
 *   PRESCRIPTION_TEMPLATE_NOT_FOUND / PRESCRIPTION_TEMPLATE_NAME_TAKEN /
 *   PRESCRIPTION_TEMPLATE_NAME_BLANK / PRESCRIPTION_TEMPLATE_DUPLICATE_MEDICATION /
 *   PRESCRIPTION_TEMPLATE_ARCHIVED / FAVORITE_MEDICATION_NOT_FOUND
 */

/* ─────────────────────────── templates ─────────────────────────── */

/** GET /pharmacist/prescription-templates — {search, include_archived, limit} */
export const listPrescriptionTemplates = (query = {}) =>
  request(ENDPOINTS.prescriptionTemplates.list, { query });

/** POST /pharmacist/prescription-templates — {name, items, is_favorite?} */
export const createPrescriptionTemplate = (data) =>
  request(ENDPOINTS.prescriptionTemplates.create, { data });

/** PATCH /pharmacist/prescription-templates/{templateId} — {name?, items?} */
export const updatePrescriptionTemplate = (templateId, data) =>
  request(ENDPOINTS.prescriptionTemplates.update, {
    params: { templateId },
    data,
  });

/** POST /pharmacist/prescription-templates/{templateId}/duplicate — {name?} */
export const duplicatePrescriptionTemplate = (templateId, data = {}) =>
  request(ENDPOINTS.prescriptionTemplates.duplicate, {
    params: { templateId },
    data,
  });

/** POST /pharmacist/prescription-templates/{templateId}/archive (soft delete) */
export const archivePrescriptionTemplate = (templateId) =>
  request(ENDPOINTS.prescriptionTemplates.archive, { params: { templateId } });

/** POST /pharmacist/prescription-templates/{templateId}/favorite — {is_favorite} */
export const setPrescriptionTemplateFavorite = (templateId, isFavorite) =>
  request(ENDPOINTS.prescriptionTemplates.setFavorite, {
    params: { templateId },
    data: { is_favorite: Boolean(isFavorite) },
  });

/** POST /pharmacist/prescription-templates/{templateId}/use (usage metadata) */
export const markPrescriptionTemplateUsed = (templateId) =>
  request(ENDPOINTS.prescriptionTemplates.markUsed, { params: { templateId } });

/* ─────────────────────── favorite medications ─────────────────────── */

/** GET /pharmacist/favorite-medications */
export const listFavoriteMedications = () =>
  request(ENDPOINTS.favoriteMedications.list);

/** POST /pharmacist/favorite-medications — idempotent star */
export const addFavoriteMedication = (medicationId) =>
  request(ENDPOINTS.favoriteMedications.add, { data: { medication_id: medicationId } });

/** DELETE /pharmacist/favorite-medications/{medicationId} */
export const removeFavoriteMedication = (medicationId) =>
  request(ENDPOINTS.favoriteMedications.remove, { params: { medicationId } });
