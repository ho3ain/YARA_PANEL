import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

/**
 * OPS-072 — «My customers» surface (OPS-061 definition, PO-signed):
 * a customer is a patient with ≥1 prescription AT THIS pharmacy. The scope
 * is server-derived from the actor's ACTIVE membership; the PII (name) is
 * gated server-side by pharmacy.customer.pii.read. No global patient
 * listing exists anywhere on this surface.
 */

/** GET /pharmacy/customers — {page, limit} → {pharmacy_id, total, page, limit, customers:[…]} */
export const getPharmacyCustomers = (query = {}) =>
  request(ENDPOINTS.pharmacy.customers, { query });

/** GET /pharmacy/customers/{patientId} — L0 identity + L1 pharmacy-scoped activity */
export const getPharmacyCustomer = (patientId) =>
  request(ENDPOINTS.pharmacy.customerDetail, { params: { patientId } });
