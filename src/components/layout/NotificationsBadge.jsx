import { IconButton, Badge } from "@mui/material";
import NotificationsIcon from "@mui/icons-material/Notifications";

import { useUnreadCount } from "../../api/hooks";

/**
 * Real unread badge only: consumes GET /notifications/unread-count through
 * the OPS-024 React Query layer. No badge is rendered while loading, on
 * error, or at zero — a fabricated count is exactly what this component
 * exists to avoid.
 */
export default function NotificationsBadge() {
  const { data } = useUnreadCount();
  const count = typeof data?.count === "number" ? data.count : null;

  if (count === null || count <= 0) {
    return (
      <IconButton aria-label="اعلان‌ها" title="اعلان‌ها">
        <NotificationsIcon />
      </IconButton>
    );
  }

  return (
    <IconButton aria-label={`اعلان‌های خوانده‌نشده: ${count}`} title="اعلان‌ها">
      <Badge badgeContent={count} color="error">
        <NotificationsIcon />
      </Badge>
    </IconButton>
  );
}
