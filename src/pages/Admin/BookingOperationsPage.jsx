import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { bookingApi } from "../../api/bookingApi";
import { normalizeApiError } from "../../api/http";
import { usePermission } from "../../auth/access";

const STATUS_LABELS = {
  HELD: "رزرو موقت",
  PENDING_CONFIRMATION: "در انتظار تأیید پزشک",
  CONFIRMED: "تأیید شده",
  IN_PROGRESS: "در حال انجام",
  COMPLETED: "تکمیل شده",
  CANCELLED: "لغو شده",
  EXPIRED: "منقضی شده",
  RESCHEDULED: "جابه‌جا شده",
  REJECTED: "رد شده",
  NO_SHOW: "عدم مراجعه بیمار",
};

const STATUS_COLORS = {
  HELD: "warning",
  PENDING_CONFIRMATION: "info",
  CONFIRMED: "success",
  IN_PROGRESS: "info",
  COMPLETED: "default",
  CANCELLED: "error",
  EXPIRED: "default",
  RESCHEDULED: "secondary",
  REJECTED: "error",
  NO_SHOW: "default",
};

export default function BookingOperationsPage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("");
  const [feedback, setFeedback] = useState(null);

  const canManage = usePermission("booking.operations.manage");

  const bookingsQ = useQuery({
    queryKey: ["booking", "opsBookings", status],
    queryFn: () =>
      bookingApi.listOpsBookings({ status: status || undefined, limit: 100 }),
  });

  const expireMutation = useMutation({
    mutationFn: () => bookingApi.expireHolds(),
    onSuccess: (res) => {
      setFeedback({
        severity: "success",
        message: `منقضی‌سازی انجام شد: ${res?.expired ?? 0} رزرو`,
      });
      queryClient.invalidateQueries({ queryKey: ["booking", "opsBookings"] });
    },
    onError: (err) => {
      setFeedback({
        severity: "error",
        message: normalizeApiError(err).message,
      });
    },
  });

  const items = bookingsQ.data?.items ?? [];

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom>
        عملیات رزرو و زمان‌بندی
      </Typography>

      {feedback ? (
        <Alert severity={feedback.severity} sx={{ mb: 2 }}>
          {feedback.message}
        </Alert>
      ) : null}

      <Stack direction="row" spacing={2} sx={{ mb: 2 }} alignItems="center">
        <TextField
          select
          label="وضعیت"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          sx={{ minWidth: 180 }}
        >
          <MenuItem value="">همه</MenuItem>
          {Object.keys(STATUS_LABELS).map((s) => (
            <MenuItem key={s} value={s}>
              {STATUS_LABELS[s]}
            </MenuItem>
          ))}
        </TextField>
        {canManage ? (
          <Button
            variant="outlined"
            onClick={() => expireMutation.mutate()}
            disabled={expireMutation.isPending}
          >
            منقضی‌سازی رزروهای موقت
          </Button>
        ) : null}
      </Stack>

      {bookingsQ.isLoading ? (
        <Typography>در حال بارگذاری…</Typography>
      ) : bookingsQ.isError ? (
        <Alert severity="error">
          {normalizeApiError(bookingsQ.error).message}
        </Alert>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>شماره رزرو</TableCell>
                <TableCell>وضعیت</TableCell>
                <TableCell>بیمار</TableCell>
                <TableCell>ارائه‌دهنده</TableCell>
                <TableCell>خدمت</TableCell>
                <TableCell>انقضای hold</TableCell>
                <TableCell>ایجاد</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((b) => (
                <TableRow key={b.booking_id}>
                  <TableCell>{b.booking_number}</TableCell>
                  <TableCell>
                    <Chip
                      label={STATUS_LABELS[b.status] ?? b.status}
                      color={STATUS_COLORS[b.status] ?? "default"}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>{b.patient_user_id?.slice(0, 8)}</TableCell>
                  <TableCell>{b.provider_user_id?.slice(0, 8)}</TableCell>
                  <TableCell>{b.service_type_key}</TableCell>
                  <TableCell>
                    {b.hold_expires_at
                      ? new Date(b.hold_expires_at).toLocaleString("fa-IR")
                      : "—"}
                  </TableCell>
                  <TableCell>
                    {b.created_at
                      ? new Date(b.created_at).toLocaleString("fa-IR")
                      : "—"}
                  </TableCell>
                </TableRow>
              ))}
              {items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7}>رزروی یافت نشد</TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
}
