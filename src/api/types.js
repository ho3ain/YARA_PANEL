/**
 * JSDoc types for the panel's consumed API surface — mirrored from
 * openapi/openapi-v1.yaml (the committed OpenAPI snapshot). The API contract
 * test pins METHOD/PATH parity against that snapshot; these typedefs document
 * the payload shapes. Decision record: no code generator is wired into this
 * CRA/JS repo, and inventing a TS toolchain for six screens is not a Phase-2
 * step — these comments must only ever restate what the spec already says.
 *
 * @typedef {Object} AuthUser
 * @property {string} user_id
 * @property {string} email
 * @property {string} role
 * @property {boolean} onboarding_completed
 * @property {string|null} preferred_language
 *
 * @typedef {Object} LoginResponse
 * @property {string} access_token
 * @property {string} refresh_token
 * @property {boolean} onboarding_completed
 * @property {string|null} preferred_language
 *
 * @typedef {Object} PrescriptionItem
 * @property {string} [drug_name]
 * @property {number} [count]
 *
 * @typedef {Object} Prescription
 * @property {string} prescription_id
 * @property {string} patient_id
 * @property {string|null} pharmacy_id
 * @property {string} [doctor_name]
 * @property {string} [doctor_license]
 * @property {string} [prescription_date]
 * @property {"PENDING"|"ACCEPTED"|"REJECTED"|"CONVERTED"|"CANCELLED"|"EXPIRED"|"FILLED"} status
 * @property {string} [notes]
 * @property {PrescriptionItem[]} items
 *
 * @typedef {Object} RefillRequest
 * @property {string} id
 * @property {string} patient_id
 * @property {string} pharmacy_id
 * @property {"PENDING"|"APPROVED"|"REJECTED"|"FULFILLED"} status
 *
 * @typedef {Object} Pharmacy
 * @property {string} pharmacy_id
 * @property {string} name
 * @property {string} [phone_number]
 * @property {string} [license_number]
 * @property {string} [address]
 * @property {string} [postal_code]
 *
 * @typedef {Object} ErrorEnvelope
 * @property {string|null} code       stable machine-readable reason (e.g. PERMISSION_DENIED)
 * @property {number|null} status
 * @property {string} message
 * @property {string|null} correlation_id
 * @property {string|null} path
 * @property {any} [details]
 */
export {};
