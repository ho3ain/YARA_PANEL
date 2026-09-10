import { useEffect, useState } from "react";
import { IconButton, Badge } from "@mui/material";
import NotificationsIcon from "@mui/icons-material/Notifications";

import { getUnreadCount } from "../../api/notificationApi";

/**
 * Real unread badge only: consumes GET /notifications/unread-count. No badge
 * is rendered while loading, on error, or at zero — a fabricated count is
 * exactly what this component exists to avoid.
 */
export default function NotificationsBadge() {
  const [count, setCount] = useState(null);

  useEffect(() => {
    let alive = true;

    getUnreadCount()
      .then((res) => {
        if (alive && typeof res.data?.count === "number") {
          setCount(res.data.count);
        }
      })
      .catch(() => undefined); // honest silence: no badge rather than a fake one

    return () => {
      alive = false;
    };
  }, []);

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
