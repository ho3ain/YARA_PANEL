import { request } from "./http";
import { ENDPOINTS } from "./endpoints";

/** GET /notifications/unread-count → { count } */
export const getUnreadCount = () =>
  request(ENDPOINTS.notifications.unreadCount);
