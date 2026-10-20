import { useParams, useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

import { usePharmacistPrescriptionDetail } from "../../api/hooks";
import PrescriptionStatusChip from "../../components/prescriptions/PrescriptionStatusChip";

/**
 * جزئیات نسخه — Phase-2 (PHR-004).
 *
 *  - داده از GET /pharmacist/prescriptions/{id} می‌آید (creator-scoped؛
 *    نسخهٔ دیگران/ناموجود → ۴۰۴ واقعی از سرور، بدون IDOR). قبلاً این صفحه
 *    endpoint بیماران (/patient/prescriptions/{id}) را صدا می‌زد که برای
 *    داروساز همیشه شکست می‌خورد.
 *  - طبق قرارداد این فضای کاری روی نسخه «تأیید/رد» وجود ندارد — آن اقدامات
 *    فقط در صف تمدید (OPS-060) هستند. دکمهٔ Approve/Reject قبلی عملاً API
 *    تمدید را با شناسهٔ نسخه صدا می‌زد (کارکرد جعلی) و حذف شد.
 *  - وضعیت‌ها فقط واژگان واقعی DB هستند؛ «تاریخچهٔ وضعیت» نمایش داده
 *    نمی‌شود چون چنین داده‌ای در قرارداد وجود ندارد (ادعای ساختگی نه).
 *  - هویت بیمار = patient_ref مات (معماری اتصال)؛ PII در payload نیست.
 */
const faNum = (n) => Number(n).toLocaleString("fa-IR");

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("fa-IR");
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("fa-IR");
}

function Field({ label, children }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body1">{children}</Typography>
    </Box>
  );
}

export default function PrescriptionDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: prescription, isPending, isError, error, refetch } =
    usePharmacistPrescriptionDetail(id);

  if (isPending) {
    return (
      <Box className="flex justify-center items-center h-96">
        <CircularProgress aria-label="در حال دریافت نسخه" />
      </Box>
    );
  }

  if (isError) {
    const notFound = error?.status === 404;
    return (
      <Box className="p-6">
        <Alert
          severity={notFound ? "warning" : "error"}
          action={
            notFound ? undefined : (
              <Button color="inherit" size="small" onClick={() => refetch()}>
                تلاش مجدد
              </Button>
            )
          }
          sx={{ mb: 2 }}
        >
          {notFound
            ? "نسخه یافت نشد یا به این حساب دسترسی ندارد."
            : "دریافت جزئیات نسخه ناموفق بود؛ لطفاً دوباره تلاش کنید."}
        </Alert>
        <Button variant="outlined" onClick={() => navigate("/pharmacy/prescriptions")}>
          بازگشت به فهرست نسخه‌ها
        </Button>
      </Box>
    );
  }

  if (!prescription) return null;

  const items = Array.isArray(prescription.items) ? prescription.items : [];

  return (
    <Box className="p-6 min-h-screen">
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ sm: "center" }}
        spacing={2}
        className="mb-6"
      >
        <Stack direction="row" spacing={2} alignItems="center">
          <Typography variant="h5" fontWeight="bold">
            نسخهٔ <span dir="ltr">#{String(prescription.prescription_id ?? "").slice(0, 8)}</span>
          </Typography>
          <PrescriptionStatusChip status={prescription.status} />
        </Stack>

        <Button variant="outlined" onClick={() => navigate("/pharmacy/prescriptions")}>
          بازگشت به فهرست
        </Button>
      </Stack>

      <Box className="grid grid-cols-12 gap-6">
        <Box className="col-span-12 lg:col-span-8">
          <Paper elevation={0} sx={{ border: 1, borderColor: "divider" }} className="p-6">
            <Typography variant="h6" className="mb-4">
              اقلام نسخه
            </Typography>

            {items.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                این نسخه قلمی ندارد.
              </Typography>
            ) : (
              <Table size="small" aria-label="اقلام نسخه">
                <TableHead>
                  <TableRow>
                    <TableCell><strong>دارو</strong></TableCell>
                    <TableCell><strong>دوز</strong></TableCell>
                    <TableCell><strong>مقدار</strong></TableCell>
                    <TableCell><strong>مدت</strong></TableCell>
                    <TableCell><strong>دستور مصرف</strong></TableCell>
                    <TableCell><strong>تحویل</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.prescription_item_id ?? item.medication_id}>
                      <TableCell>
                        {item.medication_name || item.custom_name || (
                          <span dir="ltr">{String(item.medication_id ?? "").slice(0, 8)}</span>
                        )}
                      </TableCell>
                      <TableCell>{item.dosage || "—"}</TableCell>
                      <TableCell>{faNum(item.quantity ?? 0)}</TableCell>
                      <TableCell>{item.duration || "—"}</TableCell>
                      <TableCell>{item.instructions || "—"}</TableCell>
                      <TableCell>
                        {item.is_filled ? (
                          <Chip
                            size="small"
                            color="success"
                            label={`تحویل‌شده (${faNum(item.filled_quantity ?? 0)})`}
                          />
                        ) : (
                          <Chip size="small" variant="outlined" label="تحویل‌نشده" />
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Paper>
        </Box>

        <Box className="col-span-12 lg:col-span-4">
          <Paper elevation={0} sx={{ border: 1, borderColor: "divider" }} className="p-6">
            <Typography variant="h6" className="mb-4">
              اطلاعات نسخه
            </Typography>

            <Stack spacing={2}>
              <Field label="شناسهٔ بیمار (اتصال)">
                {prescription.patient_ref ? (
                  <span dir="ltr">{prescription.patient_ref}</span>
                ) : (
                  "—"
                )}
              </Field>
              <Field label="تاریخ نسخه">{formatDate(prescription.prescription_date)}</Field>
              <Field label="پزشک">{prescription.doctor_name || "—"}</Field>
              <Field label="پروانهٔ پزشک">{prescription.doctor_license || "—"}</Field>
              <Field label="یادداشت">{prescription.notes || "—"}</Field>
              <Field label="ثبت">{formatDateTime(prescription.created_at)}</Field>
              <Field label="آخرین به‌روزرسانی">{formatDateTime(prescription.updated_at)}</Field>
            </Stack>

            <Alert severity="info" variant="outlined" sx={{ mt: 3 }}>
              روی نسخه اقدام «تأیید/رد» وجود ندارد؛ تصمیم‌های تأیید، رد و تحویل
              فقط در صف درخواست‌های تمدید انجام می‌شود.
            </Alert>
          </Paper>
        </Box>
      </Box>
    </Box>
  );
}
