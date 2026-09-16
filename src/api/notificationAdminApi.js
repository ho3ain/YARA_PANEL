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
  // The registry entry lives in the `contentAdmin` group (endpoints.js, OPS-100
  // block). It was referenced WITHOUT that group, so `endpoint` was `undefined`
  // and buildPath() threw inside the React Query queryFn: the page could only
  // ever render its error alert, never the real channel status. The page's unit
  // test mocks this whole module, which is why the defect stayed invisible —
  // src/__repoChecks__/apiQueryParams.test.js now resolves every ENDPOINTS
  // reference in src against the registry so it cannot come back.
  return request(ENDPOINTS.contentAdmin.notificationChannelStatus);
}
