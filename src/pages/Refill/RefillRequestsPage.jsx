import { useState } from "react";
import {
  Alert,
  Button,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Tabs,
  Tab,
  TextField,
  Typography,
} from "@mui/material";

import {
  usePharmacistRefills,
  useRefillLifecycleMutation,
} from "../../api/hooks";

import RefillRequestCard from "../../components/refill/RefillRequestCard";

/**
 * The workspace refill queue (OPS-024 React Query; OPS-071 revision).
 *
 * STATUS VOCABULARY — exactly the OPS-060 contract (PENDING|APPROVED|
 * REJECTED|FULFILLED). Actions are driven by the server-provided status and
 * executed by the backend RefillStateMachine; this page never writes a
 * status directly and never invents one.
 *
 * Lifecycle actions are normal mutations followed by authoritative
 * refetches — no optimistic updates, no fabricated success: the list shows
 * the server's truth after each transition (OPS-008/OPS-060 atomic state
 * machine on the backend).
 *
 * OPS-060: rejecting REQUIRES a reason (backend 400
 * REFILL_REJECT_REASON_REQUIRED otherwise), so the panel collects it in a
 * mandatory dialog instead of silently dropping it.
 *
 * 409 REFILL_CHANGED means someone else moved the refill first — the error
 * code is read from the app error envelope (`error.code`, set by
 * normalizeApiError), the queue is refreshed from the server, and the
 * pharmacist is told — never shown a fabricated success, never silently
 * retried against a stale expectation.
 */
const STATUS_TABS = [
  { value: "ALL", label: "همه" },
  { value: "PENDING", label: "در انتظار رسیدگی" },
  { value: "APPROVED", label: "تأییدشده" },
  { value: "REJECTED", label: "ردشده" },
  { value: "FULFILLED", label: "تحویل‌شده" },
];

/** The app error envelope's machine-readable code (normalizeApiError shape). */
function errorCode(error) {
  return error?.code ?? error?.response?.data?.code ?? null;
}

export default function RefillRequestsPage() {
  const [status, setStatus] = useState("ALL");
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [actionError, setActionError] = useState(null);

  const { data: refills, isPending, isError, refetch } = usePharmacistRefills(status);
  const lifecycle = useRefillLifecycleMutation();

  const refillList = Array.isArray(refills) ? refills : [];

  const runAction = (action) => async (refill) => {
    setActionError(null);
    try {
      await lifecycle.mutateAsync({ action, id: refill.id });
    } catch (error) {
      const code = errorCode(error);
      if (code === "REFILL_CHANGED") {
        setActionError(
          "این درخواست توسط کاربر دیگری تغییر کرده است؛ فهرست تازه‌سازی شد.",
        );
        refetch();
      } else if (code === "REFILL_REJECT_REASON_REQUIRED") {
        setActionError("رد کردن درخواست بدون ذکر دلیل مجاز نیست.");
      } else {
        setActionError("انجام عملیات ناموفق بود؛ لطفاً دوباره تلاش کنید.");
      }
    }
  };

  const openRejectDialog = (refill) => {
    setRejectReason("");
    setActionError(null);
    setRejectTarget(refill);
  };

  const rejectWithReason = async () => {
    if (!rejectTarget) return;
    const reason = rejectReason.trim();
    if (!reason) return;
    setActionError(null);
    try {
      await lifecycle.mutateAsync({ action: "reject", id: rejectTarget.id, reason });
      setRejectTarget(null);
    } catch (error) {
      const code = errorCode(error);
      if (code === "REFILL_CHANGED") {
        setActionError(
          "این درخواست توسط کاربر دیگری تغییر کرده است؛ فهرست تازه‌سازی شد.",
        );
        refetch();
        setRejectTarget(null);
      } else if (code === "REFILL_REJECT_REASON_REQUIRED") {
        setActionError("رد کردن درخواست بدون ذکر دلیل مجاز نیست.");
      } else {
        setActionError("انجام عملیات ناموفق بود؛ لطفاً دوباره تلاش کنید.");
      }
    }
  };

  return (
    <Container>
      <Typography variant="h5" component="h2" sx={{ mb: 1 }}>
        درخواست‌های تمدید دارو
      </Typography>

      <Tabs
        value={status}
        onChange={(e, v) => setStatus(v)}
        aria-label="فیلتر وضعیت درخواست‌های تمدید"
      >
        {STATUS_TABS.map(({ value, label }) => (
          <Tab key={value} value={value} label={label} />
        ))}
      </Tabs>

      <div style={{ marginTop: 20 }}>
        {isPending && (
          <div style={{ display: "flex", justifyContent: "center", padding: "48px 0" }}>
            <CircularProgress aria-label="در حال دریافت درخواست‌ها" />
          </div>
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
            دریافت درخواست‌های تمدید ناموفق بود؛ لطفاً دوباره تلاش کنید.
          </Alert>
        )}

        {actionError && (
          <Alert severity="warning" sx={{ mb: 2 }} onClose={() => setActionError(null)}>
            {actionError}
          </Alert>
        )}

        {!isPending && !isError && refillList.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            درخواستی در این وضعیت ثبت نشده است.
          </Typography>
        )}

        {!isPending &&
          refillList.map((r) => (
            <RefillRequestCard
              key={r.id}
              refill={r}
              busy={lifecycle.isPending}
              onApprove={runAction("approve")}
              onReject={openRejectDialog}
              onFulfill={runAction("fulfill")}
            />
          ))}
      </div>

      <Dialog
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        aria-labelledby="reject-refill-title"
      >
        <DialogTitle id="reject-refill-title">رد درخواست تمدید دارو</DialogTitle>
        <DialogContent>
          <DialogContentText>
            ذکر دلیل رد درخواست الزامی است؛ این دلیل در تاریخچهٔ سیستم ثبت می‌شود
            و به بیمار اطلاع‌رسانی می‌گردد.
          </DialogContentText>
          <TextField
            autoFocus
            required
            fullWidth
            multiline
            minRows={2}
            margin="dense"
            label="دلیل رد درخواست"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            inputProps={{ maxLength: 1000 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectTarget(null)}>انصراف</Button>
          <Button
            variant="contained"
            color="error"
            disabled={!rejectReason.trim() || lifecycle.isPending}
            onClick={rejectWithReason}
          >
            رد درخواست
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
