import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";

import { useNotificationChannelStatus } from "../../../api/hooks";

/**
 * OPS-100 — truthful notification channel status.
 *
 * This page renders exactly what the backend reports about each channel:
 * whether a real provider is configured, and the aggregate outcome counts
 * over the existing attempts/notifications tables. A channel whose provider
 * is not configured is rendered as «تنظیم نشده» with its machine reason —
 * NEVER as "0 sent / 0 delivered / success". Acceptance (پذیرش) is never
 * presented as delivery (تحویل).
 */

const CHANNEL_LABELS = {
  in_app: "درون‌برنامه (پایگاه داده)",
  email: "ایمیل",
  push: "پیام فوری (Push)",
  sms: "پیامک",
};

const PROVIDER_LABELS = {
  DATABASE: "پایگاه داده — همیشه فعال",
  SMTP: "SMTP (سرور ایمیل)",
  NONE: "هیچ",
};

const ATTEMPT_STATUS_LABELS = {
  CLAIMED: "برداشت‌شده",
  PROCESSING: "در حال ارسال",
  PROVIDER_ACCEPTED: "پذیرفته‌شده توسط ارائه‌دهنده (تحویل تأیید نشده)",
  DELIVERED: "تحویل‌شده (تأیید ارائه‌دهنده)",
  REJECTED: "ردشده",
  FAILED: "ناموفق",
  DEAD_LETTERED: "منصرف‌شده (تلاش‌ها پایان یافت)",
};

function countsToRows(map) {
  return Object.entries(map ?? {})
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([status, count]) => ({ status, count: Number(count) }));
}

function ChannelCard({ channel }) {
  return (
    <Paper sx={{ p: 2, height: "100%" }} data-testid={`channel-${channel.channel}`}>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1, flexWrap: "wrap" }}>
        <Typography variant="subtitle1" fontWeight={700}>
          {CHANNEL_LABELS[channel.channel] ?? channel.channel}
        </Typography>
        {channel.configured ? (
          <Chip size="small" color="success" label="فعال" />
        ) : (
          <Chip size="small" color="warning" label="تنظیم نشده" />
        )}
      </Stack>
      <Typography variant="body2" color="text.secondary">
        ارائه‌دهنده: {PROVIDER_LABELS[channel.provider] ?? channel.provider}
      </Typography>
      {!channel.configured && channel.reason ? (
        <Alert severity="info" sx={{ mt: 1 }}>
          ارائه‌دهنده پیکربندی نشده است ({channel.reason}) — هیچ پیامی از این
          کانال ارسال نشده و «صفر» نمایش داده نمی‌شود؛ فقط تلاش‌های واقعیِ ثبت‌شده
          زیر می‌آیند.
        </Alert>
      ) : null}
      <Divider sx={{ my: 1.5 }} />
      <Typography variant="caption" color="text.secondary">
        تلاش‌های ارسال (از جدول واقعی تلاش‌ها)
      </Typography>
      {countsToRows(channel.attempts_by_status).length === 0 ? (
        <Typography variant="body2" sx={{ mt: 0.5 }}>
          هیچ تلاش ارسالی ثبت نشده است.
        </Typography>
      ) : (
        <TableContainer component={Paper} variant="outlined" sx={{ mt: 0.5 }}>
          <Table size="small" aria-label={`آمار ${CHANNEL_LABELS[channel.channel]}`}>
            <TableHead>
              <TableRow>
                <TableCell>نتیجه</TableCell>
                <TableCell align="left">تعداد</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {countsToRows(channel.attempts_by_status).map((row) => (
                <TableRow key={row.status}>
                  <TableCell>
                    {ATTEMPT_STATUS_LABELS[row.status] ?? row.status}
                  </TableCell>
                  <TableCell align="left">
                    {row.count.toLocaleString("fa-IR")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Paper>
  );
}

export default function AdminNotificationsPage() {
  const status = useNotificationChannelStatus();

  if (status.isPending) {
    return (
      <Box sx={{ display: "grid", placeItems: "center", py: 10 }}>
        <CircularProgress aria-label="در حال دریافت وضعیت اعلان‌ها" />
      </Box>
    );
  }

  if (status.isError) {
    const code = status.error?.status ?? status.error?.response?.status;
    return (
      <Box sx={{ p: { xs: 2, md: 3 } }}>
        <Alert severity={code === 403 ? "warning" : "error"}>
          {code === 403
            ? "دسترسی به وضعیت اعلان‌ها ندارید."
            : "خطا در دریافت وضعیت کانال‌های اعلان."}
        </Alert>
        {code !== 403 ? (
          <Button variant="contained" sx={{ mt: 2 }} onClick={() => status.refetch()}>
            تلاش دوباره
          </Button>
        ) : null}
      </Box>
    );
  }

  const channels = Array.isArray(status.data?.channels)
    ? status.data.channels
    : [];

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Typography variant="h5" fontWeight={700} sx={{ mb: 1 }}>
        وضعیت کانال‌های اعلان
      </Typography>
      <Alert severity="info" sx={{ mb: 2 }}>
        «پذیرفته‌شده توسط ارائه‌دهنده» به معنای تحویل‌شده نیست؛ تحویل فقط با
        تأیید واقعی ارائه‌دهنده (webhook/receipt) ثبت می‌شود. کانال‌های بدون
        ارائه‌دهنده صادقانه «تنظیم نشده» گزارش می‌شوند.
      </Alert>
      <Grid container spacing={2}>
        {channels.map((channel) => (
          <Grid item xs={12} md={6} key={channel.channel}>
            <ChannelCard channel={channel} />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
