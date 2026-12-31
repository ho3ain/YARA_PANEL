import { ENDPOINTS } from "./endpoints";
import { request, serializeQuery } from "./http";

const unwrap = (res) => res?.data ?? res;

/** Phase 4: Scheduling, Booking & Finance API (PANEL ops surface). */
export const bookingApi = {
  // ── Patient / provider ──────────────────────────────────────────────
  createHold: (data, idempotencyKey) =>
    request(ENDPOINTS.booking.createHold, {
      data,
      headers: idempotencyKey
        ? { "Idempotency-Key": idempotencyKey }
        : undefined,
    }).then(unwrap),
  listMine: () => request(ENDPOINTS.booking.myBookings).then(unwrap),
  listProviderMine: () =>
    request(ENDPOINTS.booking.providerBookings).then(unwrap),
  getBooking: (bookingId) =>
    request(ENDPOINTS.booking.bookingDetail, {
      params: { bookingId },
    }).then(unwrap),
  cancelBooking: (bookingId, data) =>
    request(ENDPOINTS.booking.cancelBooking, {
      params: { bookingId },
      data,
    }).then(unwrap),
  rescheduleBooking: (bookingId, data) =>
    request(ENDPOINTS.booking.rescheduleBooking, {
      params: { bookingId },
      data,
    }).then(unwrap),
  recordAttendance: (bookingId, data) =>
    request(ENDPOINTS.booking.recordAttendance, {
      params: { bookingId },
      data,
    }).then(unwrap),
  initiatePayment: (bookingId, idempotencyKey) =>
    request(ENDPOINTS.booking.initiatePayment, {
      params: { bookingId },
      data: {},
      headers: { "Idempotency-Key": idempotencyKey },
    }).then(unwrap),
  payWithWallet: (bookingId, idempotencyKey) =>
    request(ENDPOINTS.booking.payWithWallet, {
      params: { bookingId },
      data: { idempotency_key: idempotencyKey },
      headers: idempotencyKey
        ? { "Idempotency-Key": idempotencyKey }
        : undefined,
    }).then(unwrap),
  verifyPayment: (bookingId, data) =>
    request(ENDPOINTS.booking.verifyPayment, {
      params: { bookingId },
      data,
    }).then(unwrap),
  getBookingPayment: (bookingId) =>
    request(ENDPOINTS.booking.bookingPayment, {
      params: { bookingId },
    }).then(unwrap),
  requestRefund: (bookingId, data, idempotencyKey) =>
    request(ENDPOINTS.booking.requestRefund, {
      params: { bookingId },
      data,
      headers: idempotencyKey
        ? { "Idempotency-Key": idempotencyKey }
        : undefined,
    }).then(unwrap),

  // ── Scheduling ──────────────────────────────────────────────────────
  listAvailability: (providerUserId, query) =>
    request(ENDPOINTS.booking.providerAvailability, {
      params: { providerUserId },
      query,
    }).then(unwrap),
  generateSlots: (providerUserId, data) =>
    request(ENDPOINTS.booking.generateSlots, {
      params: { providerUserId },
      data,
    }).then(unwrap),
  replaceExceptions: (providerUserId, data) =>
    request(ENDPOINTS.booking.replaceExceptions, {
      params: { providerUserId },
      data,
    }).then(unwrap),
  confirmBooking: (bookingId) =>
    request(ENDPOINTS.booking.confirmBooking, {
      params: { bookingId },
      data: {},
    }).then(unwrap),
  rejectBooking: (bookingId, data) =>
    request(ENDPOINTS.booking.rejectBooking, {
      params: { bookingId },
      data,
    }).then(unwrap),
  createDirectBooking: (data, idempotencyKey) =>
    request(ENDPOINTS.booking.directBooking, {
      data,
      headers: idempotencyKey
        ? { "Idempotency-Key": idempotencyKey }
        : undefined,
    }).then(unwrap),
  getWeeklySchedule: (providerUserId) =>
    request(ENDPOINTS.booking.weeklySchedule, {
      params: { providerUserId },
    }).then(unwrap),
  updateWeeklySchedule: (providerUserId, data) =>
    request(ENDPOINTS.booking.updateWeeklySchedule, {
      params: { providerUserId },
      data,
    }).then(unwrap),
  setDailyOverride: (providerUserId, data) =>
    request(ENDPOINTS.booking.dailyOverride, {
      params: { providerUserId },
      data,
    }).then(unwrap),
  previewConflicts: (providerUserId, data) =>
    request(ENDPOINTS.booking.previewConflicts, {
      params: { providerUserId },
      data,
    }).then(unwrap),
  listProviderWaitlist: (providerUserId) =>
    request(ENDPOINTS.booking.providerWaitlist, {
      params: { providerUserId },
    }).then(unwrap),
  processWaitlistRelease: (data) =>
    request(ENDPOINTS.booking.processWaitlistRelease, {
      data,
    }).then(unwrap),
  delegateStaff: (providerUserId, data) =>
    request(ENDPOINTS.booking.delegateStaff, {
      params: { providerUserId },
      data,
    }).then(unwrap),
  listDelegatedStaff: (providerUserId) =>
    request(ENDPOINTS.booking.listDelegatedStaff, {
      params: { providerUserId },
    }).then(unwrap),
  listAccessibleProviders: () =>
    request(ENDPOINTS.booking.accessibleProviders).then(unwrap),
  getProviderAnalytics: (providerUserId, query) =>
    request(ENDPOINTS.booking.providerAnalytics, {
      params: { providerUserId },
      query,
    }).then(unwrap),
  getOpsAnalytics: (query) =>
    request(ENDPOINTS.booking.opsAnalytics, { query }).then(unwrap),
  listProviderLocations: (providerUserId) =>
    request(ENDPOINTS.booking.providerLocations, {
      params: { providerUserId },
    }).then(unwrap),
  createProviderLocation: (providerUserId, data) =>
    request(ENDPOINTS.booking.createProviderLocation, {
      params: { providerUserId },
      data,
    }).then(unwrap),
  deleteProviderLocation: (providerUserId, locationId) =>
    request(ENDPOINTS.booking.deleteProviderLocation, {
      params: { providerUserId, locationId },
    }).then(unwrap),
  getProviderServices: (providerUserId) =>
    request(ENDPOINTS.booking.providerServices, {
      params: { providerUserId },
    }).then(unwrap),

  // ── Ops ─────────────────────────────────────────────────────────────
  listOpsBookings: (query) =>
    request(ENDPOINTS.booking.opsBookings, {
      query,
      paramsSerializer: serializeQuery,
    }).then(unwrap),
  listOpsTransactions: (query) =>
    request(ENDPOINTS.booking.opsTransactions, {
      query,
      paramsSerializer: serializeQuery,
    }).then(unwrap),
  listOpsPayouts: (query) =>
    request(ENDPOINTS.booking.opsPayouts, {
      query,
      paramsSerializer: serializeQuery,
    }).then(unwrap),
  processPayout: (payoutId) =>
    request(ENDPOINTS.booking.processPayout, {
      params: { payoutId },
      data: {},
    }).then(unwrap),
  confirmPayout: (payoutId, data) =>
    request(ENDPOINTS.booking.confirmPayout, {
      params: { payoutId },
      data,
    }).then(unwrap),
  releasePayoutHold: (payoutId, data) =>
    request(ENDPOINTS.booking.releasePayoutHold, {
      params: { payoutId },
      data,
    }).then(unwrap),
  listCommissions: (query) =>
    request(ENDPOINTS.booking.opsCommissions, {
      query,
      paramsSerializer: serializeQuery,
    }).then(unwrap),
  listPolicies: (kind) =>
    request(ENDPOINTS.booking.listPolicies, { params: { kind } }).then(unwrap),
  createPolicyVersion: (kind, data) =>
    request(ENDPOINTS.booking.createPolicyVersion, {
      params: { kind },
      data,
    }).then(unwrap),
  activatePolicy: (kind, version, data) =>
    request(ENDPOINTS.booking.activatePolicy, {
      params: { kind, version },
      data,
    }).then(unwrap),
  validatePromotion: (data) =>
    request(ENDPOINTS.booking.validatePromotion, { data }).then(unwrap),
  createPromotion: (data) =>
    request(ENDPOINTS.booking.createPromotion, { data }).then(unwrap),
  listPromotions: (query) =>
    request(ENDPOINTS.booking.listPromotions, { query }).then(unwrap),
  togglePromotion: (promotionId, active) =>
    request(ENDPOINTS.booking.togglePromotion, {
      params: { promotionId },
      data: { active },
    }).then(unwrap),
  listPromotionRedemptions: (promotionId, query) =>
    request(ENDPOINTS.booking.listPromotionRedemptions, {
      params: { promotionId },
      query,
    }).then(unwrap),
  listAllPromotionRedemptions: (query) =>
    request(ENDPOINTS.booking.listAllPromotionRedemptions, { query }).then(unwrap),
  listDiscountRules: (query) =>
    request(ENDPOINTS.booking.listDiscountRules, { query }).then(unwrap),
  createDiscountRule: (data) =>
    request(ENDPOINTS.booking.createDiscountRule, { data }).then(unwrap),
  toggleDiscountRule: (ruleId, active) =>
    request(ENDPOINTS.booking.toggleDiscountRule, {
      params: { ruleId },
      data: { active },
    }).then(unwrap),
  deleteDiscountRule: (ruleId) =>
    request(ENDPOINTS.booking.deleteDiscountRule, {
      params: { ruleId },
    }).then(unwrap),
  ensurePayout: (bookingId) =>
    request(ENDPOINTS.booking.ensurePayout, {
      params: { bookingId },
      data: {},
    }).then(unwrap),
  ensureCommission: (bookingId, data) =>
    request(ENDPOINTS.booking.ensureCommission, {
      params: { bookingId },
      data,
    }).then(unwrap),
  expireHolds: () =>
    request(ENDPOINTS.booking.expireHolds, { data: {} }).then(unwrap),
  expireStalePayments: () =>
    request(ENDPOINTS.booking.expireStalePayments, { data: {} }).then(unwrap),
};
