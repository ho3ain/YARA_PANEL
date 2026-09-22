import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  LinearProgress,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

import { useAdminVerificationQueue } from "../../api/hooks";
import { decideAdminVerification } from "../../api/adminApi";

/**
 * OPS-034 — the verification queue (org.verify): the REAL rows behind the
 * dashboard alert. Approve/reject call the audited endpoints; rejection
 * REQUIRES a written reason (the backend enforces it — a 400 here is shown,
 * not swallowed). A 403 means the session lost org.verify and is shown as a
 * permission problem — never as an empty queue.
 */
const faStatus = { PENDING: "در انتظار", APPROVED: "تأییدشده", REJECTED: "ردشده" };
const faEntity = { doctor: "پزشک", pharmacy: "داروخانه" };
const STATUSES = ["PENDING", "APPROVED", "REJECTED"];
/** ADM-017 — the runbook's Type filter (نوع): همه / پزشک / داروخانه. */
const TYPES = [
  { value: "", label: "همه" },
  { value: "doctor", label: "پزشک" },
  { value: "pharmacy", label: "داروخانه" },
];

export default function AdminVerificationQueuePage() {
  const [status, setStatus] = useState("PENDING");
  const [type, setType] = useState("");
  const [decide, setDecide] = useState(null); // { row, decision }
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null);

  const { data, isPending, isError, isFetching, refetch } = useAdminVerificationQueue(status, type || undefined);
  const items = Array.isArray(data?.items) ? data.items : [];

  const openDialog = (row, decision) => {
    setDecide({ row, decision });
    setNote("");
    setError(null);
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await decideAdminVerification(decide.row.entity_type, decide.row.entity_id, decide.decision, note.trim());
      setDone(
        decide.decision === "APPROVED"
          ? `پروندهٔ «${decide.row.name}» تأیید شد.`
          : `پروندهٔ «${decide.row.name}» با ذکر دلیل رد شد.`,
      );
      setDecide(null);
      await refetch();
    } catch (err) {
      setError(
        err?.code === "MISSING_NOTE" || err?.status === 400
          ? "رد پرونده بدون نوشتن دلیل مجاز نیست."
          : "ثبت تصمیم ناموفق بود؛ لطفاً دوباره تلاش کنید.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        صف تأیید صلاحیت
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        همان ردیف‌های واقعی پشت هشدار داشبورد؛ هر تصمیم در حسابرسی ثبت می‌شود.
      </Typography>

      <TextField
        select
        size="small"
        label="وضعیت"
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        sx={{ minWidth: 160, mb: 2 }}
      >
        {STATUSES.map((s) => (
          <MenuItem key={s} value={s}>
            {faStatus[s]}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        select
        size="small"
        label="نوع"
        value={type}
        onChange={(e) => setType(e.target.value)}
        sx={{ minWidth: 160, mb: 2, ml: { xs: 0, sm: 2 } }}
      >
        {TYPES.map((t) => (
          <MenuItem key={t.value} value={t.value}>
            {t.label}
          </MenuItem>
        ))}
      </TextField>

      {done && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setDone(null)}>
          {done}
        </Alert>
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
          دریافت صف ناموفق بود؛ لطفاً دوباره تلاش کنید.
        </Alert>
      )}

      <TableContainer>
        {isFetching && <LinearProgress aria-label="در حال بارگذاری" />}
        <Table size="small" aria-label="صف تأیید">
          <TableHead>
            <TableRow>
              <TableCell>نام</TableCell>
              <TableCell>نوع</TableCell>
              <TableCell>وضعیت</TableCell>
              <TableCell>تصمیم</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isPending &&
              [0, 1, 2].map((i) => (
                <TableRow key={`skeleton-${i}`}>
                  <TableCell colSpan={4}>…</TableCell>
                </TableRow>
              ))}

            {!isPending && !isError && items.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} align="center">
                  <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                    پرونده‌ای با این وضعیت وجود ندارد.
                  </Typography>
                </TableCell>
              </TableRow>
            )}

            {!isPending &&
              items.map((row) => (
                <TableRow key={`${row.entity_type}-${row.entity_id}`} hover>
                  <TableCell>{row.name}</TableCell>
                  <TableCell>{faEntity[row.entity_type] ?? row.entity_type}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={faStatus[row.verification_status] ?? row.verification_status}
                      color={
                        row.verification_status === "APPROVED"
                          ? "success"
                          : row.verification_status === "REJECTED"
                            ? "error"
                            : "warning"
                      }
                    />
                  </TableCell>
                  <TableCell>
                    {row.verification_status === "PENDING" ? (
                      <Box sx={{ display: "flex", gap: 1 }}>
                        <Button
                          size="small"
                          variant="contained"
                          color="success"
                          onClick={() => openDialog(row, "APPROVED")}
                        >
                          تأیید
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          onClick={() => openDialog(row, "REJECTED")}
                        >
                          رد
                        </Button>
                      </Box>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={Boolean(decide)} onClose={() => setDecide(null)}>
        <DialogTitle>
          {decide?.decision === "APPROVED"
            ? `تأیید «${decide?.row?.name}»`
            : `رد «${decide?.row?.name}»`}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {decide?.decision === "APPROVED"
              ? "تأیید می‌تواند همراه یک یادداشت باشد."
              : "رد پرونده بدون نوشتن دلیل مجاز نیست."}
          </Typography>
          <TextField
            label="یادداشت / دلیل"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            fullWidth
            multiline
            minRows={2}
          />
          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDecide(null)}>انصراف</Button>
          <Button
            onClick={submit}
            disabled={busy || (decide?.decision === "REJECTED" && !note.trim())}
            variant="contained"
            color={decide?.decision === "APPROVED" ? "success" : "error"}
          >
            {decide?.decision === "APPROVED" ? "تأیید نهایی" : "رد با ذکر دلیل"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
