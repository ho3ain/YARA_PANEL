import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import {
  useDoctorPatients,
  useDoctorThreads,
  useOpenDoctorThread,
} from "../../api/hooks";

const faDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(date);
};

/** OPS-047 pattern — the idempotency key of ONE logical open attempt. */
const newOpenKey = () => {
  /* eslint-disable no-undef */
  const c = typeof crypto !== "undefined" ? crypto : null;
  /* eslint-enable no-undef */
  return c && typeof c.randomUUID === "function"
    ? c.randomUUID()
    : `open-${Date.now()}-${Math.random()}`;
};

/**
 * OPS-082 — /doctor/messages — the doctor's care threads.
 *
 * The list is the SERVER's relationship-scoped result (type=doctor_patient);
 * opening a thread is the ONE idempotent backend route — a repeated open
 * with the same connected patient returns the SAME conversation. No client
 * state pretends a thread exists before the server confirms it.
 */
export default function DoctorMessagesPage() {
  const navigate = useNavigate();
  const [selectedPatient, setSelectedPatient] = useState("");
  const [openError, setOpenError] = useState(null);
  // ONE logical open attempt keeps ONE key until it settles (retry-safe).
  const openKeyRef = useRef(newOpenKey());

  const threads = useDoctorThreads({
    type: "doctor_patient",
    page: 1,
    limit: 20,
  });
  const patients = useDoctorPatients({ page: 1, limit: 100 });
  const openThread = useOpenDoctorThread();

  const patientOptions = useMemo(
    () => (Array.isArray(patients.data?.patients) ? patients.data.patients : []),
    [patients.data],
  );

  const startThread = () => {
    if (!selectedPatient) return;
    setOpenError(null);
    openThread.mutate(
      {
        payload: { patient_id: selectedPatient },
        idempotencyKey: openKeyRef.current,
      },
      {
        onSuccess: (data) => {
          openKeyRef.current = newOpenKey(); // attempt settled — next open is a NEW logical one
          navigate(`/doctor/messages/${data.conversation_id}`);
        },
        onError: (error) => {
          openKeyRef.current = newOpenKey();
          const status = error?.status ?? error?.response?.status;
          setOpenError(
            status === 403
              ? "این بیمار در فهرست بیماران شما نیست؛ گفتگو فقط با بیماران متصل امکان‌پذیر است."
              : "ایجاد گفتگو ناموفق بود. دوباره تلاش کنید.",
          );
        },
      },
    );
  };

  if (threads.isPending) {
    return (
      <Box sx={{ display: "grid", placeItems: "center", py: 10 }}>
        <CircularProgress aria-label="در حال دریافت گفتگوها" />
      </Box>
    );
  }

  if (threads.isError) {
    return (
      <Box sx={{ p: { xs: 2, md: 3 } }}>
        <Alert severity="error">
          <Typography variant="subtitle1" fontWeight={700}>
            خطا در دریافت گفتگوها
          </Typography>
          <Typography variant="body2">دوباره تلاش کنید.</Typography>
        </Alert>
      </Box>
    );
  }

  const items = Array.isArray(threads.data?.items) ? threads.data.items : [];

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 860, mx: "auto" }}>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        گفتگوها
      </Typography>

      <Paper sx={{ p: 2, mb: 3 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <TextField
            select
            fullWidth
            label="شروع گفتگو با بیمار"
            value={selectedPatient}
            onChange={(e) => setSelectedPatient(e.target.value)}
            disabled={patientOptions.length === 0}
            helperText={
              patientOptions.length === 0
                ? "هنوز بیماری به شما متصل نیست."
                : "فقط بیماران متصل‌شده به شما در فهرست هستند."
            }
          >
            {patientOptions.map((patient) => (
              <MenuItem key={patient.patient_id} value={patient.patient_id}>
                {[patient.first_name, patient.last_name].filter(Boolean).join(" ") ||
                  "بدون نام ثبت‌شده"}
              </MenuItem>
            ))}
          </TextField>
          <Button
            variant="contained"
            onClick={startThread}
            disabled={!selectedPatient || openThread.isPending}
          >
            {openThread.isPending ? <CircularProgress size={22} /> : "ایجاد گفتگو"}
          </Button>
        </Stack>
        {openError ? (
          <Alert severity="warning" sx={{ mt: 2 }}>
            {openError}
          </Alert>
        ) : null}
      </Paper>

      {items.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: "center" }}>
          <Typography variant="h6" gutterBottom>
            هنوز گفتگویی ندارید
          </Typography>
          <Typography variant="body2" color="text.secondary">
            برای شروع، یکی از بیماران متصل را انتخاب کنید.
          </Typography>
        </Paper>
      ) : (
        <Stack spacing={1}>
          {items.map((thread) => (
            <Paper
              key={thread.conversation_id}
              sx={{ p: 2, cursor: "pointer" }}
              onClick={() => navigate(`/doctor/messages/${thread.conversation_id}`)}
            >
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
              >
                <Typography variant="subtitle1" fontWeight={600}>
                  {thread.subject || "گفتگوی مراقبت"}
                </Typography>
                <Chip label="فعال" color="success" size="small" />
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                آخرین به‌روزرسانی: {faDate(thread.updated_at) ?? "—"}
              </Typography>
            </Paper>
          ))}
        </Stack>
      )}
    </Box>
  );
}
