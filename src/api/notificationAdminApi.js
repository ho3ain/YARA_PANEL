import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

/**
 * OPS-100 — admin notification surface (read-only consumer).
 *
 * The backend exposes exactly one aggregate read: per-channel provider
 * configuration + outcome counts over the existing attempts/notifications
 * tables. This module invents nothing: unconfigured channels arrive with
 * reason PROVIDER_NOT_CONFIGURED and the UI must render them as NOT
 * CONFIGURED — never as "0 sent" or success.
 */

export function getNotificationChannelStatus() {
  return request(ENDPOINTS.notificationChannelStatus);
}
