import { Link as RouterLink, useParams } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Paper,
  Typography,
} from "@mui/material";

import { usePharmacyCustomerDetail } from "../../api/hooks";

/**
 * OPS-072 — one customer's file, exactly the L0/L1 payload the backend
 * authorizes: identity = name only (the route is gated server-side by
 * pharmacy.customer.pii.read); activity = prescriptions and refill requests
 * of THIS pharmacy, server-bounded lists + counts. This page renders what
 * arrives — it never re-derives, re-fetches global patient data, or guesses
 * at fields that are not in the contract. A 404 means "not a customer of
 * this pharmacy" and is stated as such.
 */
const faDate = (iso) =>
  iso ? new Date(iso).toLocaleString("fa-IR") : "—";

const STATUS_LABELS = {
  PENDING: "در انتظار رسیدگی",
  APPROVED: "تأییدشده",
  REJECTED: "ردشده",
  FULFILLED: "تحویل‌شده",
};

const RX_STATUS_LABELS = {
  PENDING: "در انتظار",
  ACCEPTED: "پذیرفته‌شده",
  REJECTED: "ردشده",
  CONVERTED: "تبدیل‌شده",
  CANCELLED: "لغوشده",
  EXPIRED: "منقضی‌شده",
  FILLED: "صادرشده",
};

export default function PharmacyCustomerDetailPage() {
  const { patientId } = useParams();
  const { data, isPending, isError, error, refetch } =
    usePharmacyCustomerDetail(patientId);

  if (isPending) {
    return (
      <Container>
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress aria-label="در حال دریافت پرونده مشتری" />
        </Box>
      </Container>
    );
  }

  if (isError) {
    return (
      <Container>
        <Alert
          severity={error?.status === 404 ? "info" : "error"}
          sx={{ mb: 2 }}
          action={
            error?.status !== 404 ? (
              <Button color="inherit" size="small" onClick={() => refetch()}>
                تلاش مجدد
              </Button>
            ) : undefined
          }
        >
          {error?.status === 404
            ? "این بیمار مشتری این داروخانه نیست یا وجود ندارد."
            : error?.status === 403
              ? "دسترسی به اطلاعات هویتی مشتریان برای حساب شما مجاز نیست."
              : "دریافت پرونده مشتری ناموفق بود."}
        </Alert>
        <RouterLink to="/pharmacy/customers">بازگشت به فهرست مشتریان</RouterLink>
      </Container>
    );
  }

  const customer = data?.customer ?? {};
  const prescriptions = data?.prescriptions ?? { total: 0, recent: [] };
  const refills = data?.refills ?? { total: 0, by_status: {}, recent: [] };

  return (
    <Container>
      <Typography variant="h5" component="h2">
        پرونده مشتری: {customer.first_name ?? "—"} {customer.last_name ?? ""}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        مشتری از {faDate(customer.patient_since)}
      </Typography>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="subtitle1" gutterBottom>
          نسخه‌های این داروخانه: {prescriptions.total}
        </Typography>
        {prescriptions.recent?.length ? (
          prescriptions.recent.map((rx) => (
            <Typography key={rx.prescription_id} variant="body2">
              نسخهٔ {rx.prescription_id.slice(0, 8)} —{" "}
              {RX_STATUS_LABELS[rx.status] ?? rx.status} — {faDate(rx.created_at)}
            </Typography>
          ))
        ) : (
          <Typography variant="body2" color="text.secondary">
            نسخه‌ای ثبت نشده است.
          </Typography>
        )}
      </Paper>

      <Paper sx={{ p: 3 }}>
        <Typography variant="subtitle1" gutterBottom>
          درخواست‌های تمدید: {refills.total}
        </Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 2 }}>
          {Object.entries(refills.by_status ?? {}).map(([status, count]) => (
            <Chip
              key={status}
              label={`${STATUS_LABELS[status] ?? status}: ${count}`}
            />
          ))}
          {(refills.total ?? 0) === 0 && (
            <Typography variant="body2" color="text.secondary">
              درخواست تمدیدی ثبت نشده است.
            </Typography>
          )}
        </Box>
        <Divider sx={{ mb: 1 }} />
        {refills.recent?.length ? (
          refills.recent.map((r) => (
            <Typography key={r.id} variant="body2">
              درخواست {r.id.slice(0, 8)} — {STATUS_LABELS[r.status] ?? r.status}{" "}
              — {faDate(r.created_at)}
            </Typography>
          ))
        ) : (
          <Typography variant="body2" color="text.secondary">
            موردی برای نمایش نیست.
          </Typography>
        )}
      </Paper>

      <Box sx={{ mt: 2 }}>
        <RouterLink to="/pharmacy/customers">بازگشت به فهرست مشتریان</RouterLink>
      </Box>
    </Container>
  );
}
