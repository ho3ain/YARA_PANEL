import { Link as RouterLink } from "react-router-dom";
import {
  Alert,
  Box,
  Link,
  List,
  ListItem,
  ListItemText,
  Paper,
  Skeleton,
  Typography,
} from "@mui/material";

import { useAuth } from "../../context/AuthContext";
import { useDoctorProfile } from "../../api/hooks";

const VERIFICATION_LABELS = {
  PENDING: "در انتظار بررسی",
  APPROVED: "تأییدشده",
  REJECTED: "ردشده",
};

/**
 * OPS-080 — the doctor workspace entry. This page fabricates NOTHING:
 * the only data it shows is the real signed-in identity (auth session) and
 * the real OPS-013 profile (license + verification). Workspace sections
 * (patients, conversations) are REAL routes added by OPS-081/082 — each one
 * exists in the sidebar only when its implementation exists. No counters,
 * no «recent activity», no placeholders that pretend data is coming.
 */
export default function DoctorDashboardPage() {
  const { user } = useAuth();
  const { data: profile, isPending, isError } = useDoctorProfile();

  return (
    <Box sx={{ display: "grid", gap: 3, maxWidth: 860, mx: "auto", mt: 3 }}>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h5" fontWeight={700} gutterBottom>
          فضای کاری پزشک
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {user?.email ? `کاربر: ${user.email}` : "کاربر ناشناس"}
        </Typography>
      </Paper>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          پروفایل حرفه‌ای
        </Typography>
        {isPending && (
          <Box sx={{ display: "grid", gap: 1 }} aria-busy="true">
            <Skeleton height={28} />
            <Skeleton height={28} width="70%" />
            <Typography variant="caption" color="text.secondary">
              در حال دریافت پروفایل واقعی…
            </Typography>
          </Box>
        )}
        {isError && (
          <Alert severity="warning" sx={{ mt: 1 }}>
            دریافت پروفایل ناموفق بود؛ از بخش «پروفایل پزشک» می‌توانید دوباره
            تلاش کنید یا آن را بسازید.
          </Alert>
        )}
        {!isPending && !isError && profile && (
          <>
            <Typography variant="body1">
              {profile.first_name ?? "—"} {profile.last_name ?? ""}
            </Typography>
            <Typography variant="body2">شماره پروانه: {profile.license_number}</Typography>
            <Typography variant="body2">
              وضعیت تأیید: {VERIFICATION_LABELS[profile.verification_status] ?? profile.verification_status} (فقط-خواندنی)
            </Typography>
            <Link component={RouterLink} to="/doctor/profile" sx={{ mt: 1, display: "inline-block" }}>
              مشاهده/ویرایش پروفایل
            </Link>
          </>
        )}
      </Paper>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          بخش‌های فضای کاری
        </Typography>
        <List>
          <ListItem disableGutters>
            <ListItemText
              primary={<Link component={RouterLink} to="/doctor/patients">بیماران من</Link>}
              secondary="فهرست بیماران متصل‌شده از طریق رابطهٔ فعال (OPS-081)"
            />
          </ListItem>
          <ListItem disableGutters>
            <ListItemText
              primary={<Link component={RouterLink} to="/doctor/messages">گفتگوها</Link>}
              secondary="گفتگوی درمانی با بیمارانِ متصل (OPS-082)"
            />
          </ListItem>
        </List>
      </Paper>
    </Box>
  );
}
