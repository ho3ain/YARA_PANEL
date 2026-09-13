import { useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

import { usePharmacyCustomers } from "../../api/hooks";

/**
 * OPS-072 — «مشتریان داروخانه» (the canonical OPS-061 customer projection).
 *
 * DATA TRUTHFULNESS: every row comes from GET /pharmacy/customers — the
 * backend decides who is a customer (≥1 prescription at THIS pharmacy) and
 * computes every count. This page never invents rows or totals, never pages
 * client-side (the params ARE the request), and renders exactly the fields
 * the server authorizes (L0 name only — gated server-side by
 * pharmacy.customer.pii.read; a 403 for a pharmacist without the grant is
 * shown truthfully, never papered over).
 */
const faDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("fa-IR") : "—";

export default function PharmacyCustomersPage() {
  const [page, setPage] = useState(1);
  const limit = 10;

  const { data, isPending, isError, error, refetch } = usePharmacyCustomers({
    page,
    limit,
  });

  const customers = Array.isArray(data?.customers) ? data.customers : [];
  const total = Number(data?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <Container>
      <Typography variant="h5" component="h2" sx={{ mb: 1 }}>
        مشتریان داروخانه
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        مشتری = بیماری که حداقل یک نسخه در این داروخانه داشته است (تعریف رسمی
        محصول)؛ شمارش‌ها از داده‌های واقعی همین داروخانه می‌آید.
      </Typography>

      {isPending && (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress aria-label="در حال دریافت مشتریان" />
        </Box>
      )}

      {isError && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={() => refetch()}>
              تلاش مجدد
            </Button>
          }
        >
          {error?.status === 403
            ? "دسترسی به اطلاعات هویتی مشتریان برای حساب شما مجاز نیست (مجوز pharmacy.customer.pii.read لازم است)."
            : "دریافت فهرست مشتریان ناموفق بود؛ لطفاً دوباره تلاش کنید."}
        </Alert>
      )}

      {!isPending && !isError && customers.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          هنوز مشتری‌ای در این داروخانه ثبت نشده است.
        </Typography>
      )}

      {!isPending && !isError && customers.length > 0 && (
        <>
          <TableContainer component={Paper}>
            <Table size="small" aria-label="فهرست مشتریان داروخانه">
              <TableHead>
                <TableRow>
                  <TableCell>مشتری</TableCell>
                  <TableCell align="right">تعداد نسخه</TableCell>
                  <TableCell align="right">اولین نسخه</TableCell>
                  <TableCell align="right">آخرین نسخه</TableCell>
                  <TableCell align="right">درخواست تمدید</TableCell>
                  <TableCell> </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {customers.map((c) => (
                  <TableRow key={c.patient_id}>
                    <TableCell component="th" scope="row">
                      {c.first_name ?? "—"} {c.last_name ?? ""}
                    </TableCell>
                    <TableCell align="right">{c.prescription_count}</TableCell>
                    <TableCell align="right">
                      {faDate(c.first_prescription_at)}
                    </TableCell>
                    <TableCell align="right">
                      {faDate(c.last_prescription_at)}
                    </TableCell>
                    <TableCell align="right">
                      {c.refill_request_count}
                    </TableCell>
                    <TableCell align="left">
                      <RouterLink to={`/pharmacy/customers/${c.patient_id}`}>
                        پرونده
                      </RouterLink>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <Box sx={{ display: "flex", gap: 2, mt: 2, alignItems: "center" }}>
            <Button
              size="small"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              صفحه قبل
            </Button>
            <Typography variant="body2">
              صفحه {data?.page ?? page} از {totalPages} — مجموع {total}
            </Typography>
            <Button
              size="small"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              صفحه بعد
            </Button>
          </Box>
        </>
      )}
    </Container>
  );
}
