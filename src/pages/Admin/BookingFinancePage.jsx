import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { bookingApi } from "../../api/bookingApi";
import { normalizeApiError } from "../../api/http";
import { usePermission } from "../../auth/access";

const PAYOUT_LABELS = {
  PENDING: "در انتظار",
  ELIGIBLE: "واجد شرایط",
  PROCESSING: "در حال پرداخت",
  PAID: "پرداخت شده",
  FAILED: "ناموفق",
  REVERSED: "برگشت خورده",
  ON_HOLD: "متوقف",
};

const PAYOUT_COLORS = {
  PENDING: "warning",
  ELIGIBLE: "info",
  PROCESSING: "secondary",
  PAID: "success",
  FAILED: "error",
  REVERSED: "error",
  ON_HOLD: "default",
};

const TX_STATUS_LABELS = {
  CAPTURED: "موفق",
  AUTHORIZED: "مجوز پرداخت",
  FAILED: "ناموفق",
  CANCELLED: "لغو شده",
  CREATED: "در انتظار پرداخت",
  PENDING: "در حال پردازش",
  EXPIRED: "منقضی شده",
  RECONCILIATION_REQUIRED: "نیازمند بازبینی",
  REFUNDED: "مسترد شده",
  PARTIALLY_REFUNDED: "استرداد جزئی",
};

const TX_STATUS_COLORS = {
  CAPTURED: "success",
  AUTHORIZED: "info",
  FAILED: "error",
  CANCELLED: "default",
  CREATED: "warning",
  PENDING: "info",
  EXPIRED: "default",
  RECONCILIATION_REQUIRED: "warning",
  REFUNDED: "secondary",
  PARTIALLY_REFUNDED: "secondary",
};

const GATEWAY_LABELS = {
  wallet: "کیف پول سلامت یارا",
  sandbox: "درگاه شاپرک (SandBox)",
  shaparak: "درگاه شاپرک",
  unconfigured: "درگاه اینترنتی شتاب",
};

export default function BookingFinancePage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("payouts");
  const [status, setStatus] = useState("");
  const [txStatus, setTxStatus] = useState("");
  const [txGateway, setTxGateway] = useState("");
  const [txSearch, setTxSearch] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [confirmRef, setConfirmRef] = useState("");
  const [confirmReason, setConfirmReason] = useState("");

  const canManage = usePermission("booking.operations.manage");

  const payoutsQ = useQuery({
    queryKey: ["booking", "opsPayouts", status],
    queryFn: () =>
      bookingApi.listOpsPayouts({ status: status || undefined, limit: 100 }),
    enabled: tab === "payouts",
  });

  const commissionsQ = useQuery({
    queryKey: ["booking", "opsCommissions"],
    queryFn: () => bookingApi.listCommissions({ limit: 100 }),
    enabled: tab === "commissions",
  });

  const transactionsQ = useQuery({
    queryKey: ["booking", "opsTransactions", txStatus, txGateway, txSearch],
    queryFn: () =>
      bookingApi.listOpsTransactions({
        status: txStatus || undefined,
        gateway: txGateway || undefined,
        search: txSearch || undefined,
        limit: 100,
      }),
    enabled: tab === "transactions",
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["booking", "opsPayouts"] });
    queryClient.invalidateQueries({ queryKey: ["booking", "opsCommissions"] });
    queryClient.invalidateQueries({ queryKey: ["booking", "opsTransactions"] });
  };

  const processMutation = useMutation({
    mutationFn: (payoutId) => bookingApi.processPayout(payoutId),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "پرداخت آغاز شد" });
      invalidate();
    },
    onError: (err) =>
      setFeedback({
        severity: "error",
        message: normalizeApiError(err).message,
      }),
  });

  const confirmMutation = useMutation({
    mutationFn: (payoutId) =>
      bookingApi.confirmPayout(payoutId, {
        payment_reference: confirmRef,
        reason: confirmReason,
      }),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "پرداخت تأیید شد" });
      setConfirmRef("");
      setConfirmReason("");
      invalidate();
    },
    onError: (err) =>
      setFeedback({
        severity: "error",
        message: normalizeApiError(err).message,
      }),
  });

  const releaseMutation = useMutation({
    mutationFn: (payoutId) =>
      bookingApi.releasePayoutHold(payoutId, {
        reason: "آزادسازی پس از بررسی",
      }),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "توقف پرداخت آزاد شد" });
      invalidate();
    },
    onError: (err) =>
      setFeedback({
        severity: "error",
        message: normalizeApiError(err).message,
      }),
  });

  const payouts = payoutsQ.data?.items ?? [];
  const commissions = commissionsQ.data?.items ?? [];
  const transactions = transactionsQ.data?.items ?? [];

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom>
        امور مالی و تراکنش‌های رزرو نوبت
      </Typography>

      {feedback ? (
        <Alert severity={feedback.severity} sx={{ mb: 2 }}>
          {feedback.message}
        </Alert>
      ) : null}

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab value="payouts" label="پرداخت‌های ارائه‌دهنده" />
        <Tab value="commissions" label="کمیسیون پلتفرم" />
        <Tab value="transactions" label="تراکنش‌های پرداخت و درگاه" />
      </Tabs>

      {tab === "transactions" ? (
        <>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            sx={{ mb: 2 }}
            alignItems="center"
          >
            <TextField
              size="small"
              label="جستجو (کد پیگیری یا شماره نوبت)"
              value={txSearch}
              onChange={(e) => setTxSearch(e.target.value)}
              sx={{ minWidth: 260 }}
            />
            <TextField
              select
              size="small"
              label="وضعیت تراکنش"
              value={txStatus}
              onChange={(e) => setTxStatus(e.target.value)}
              sx={{ minWidth: 180 }}
            >
              <MenuItem value="">همه وضعیت‌ها</MenuItem>
              {Object.keys(TX_STATUS_LABELS).map((s) => (
                <MenuItem key={s} value={s}>
                  {TX_STATUS_LABELS[s]}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              size="small"
              label="درگاه / روش پرداخت"
              value={txGateway}
              onChange={(e) => setTxGateway(e.target.value)}
              sx={{ minWidth: 180 }}
            >
              <MenuItem value="">همه درگاه‌ها</MenuItem>
              <MenuItem value="wallet">کیف پول یارا</MenuItem>
              <MenuItem value="sandbox">شاپرک (SandBox)</MenuItem>
              <MenuItem value="shaparak">شاپرک رسمی</MenuItem>
            </TextField>
          </Stack>

          {transactionsQ.isLoading ? (
            <Typography>در حال بارگذاری تراکنش‌ها…</Typography>
          ) : transactionsQ.isError ? (
            <Alert severity="error">
              {normalizeApiError(transactionsQ.error).message}
            </Alert>
          ) : (
            <TableContainer component={Paper}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>کد پیگیری رسمی</TableCell>
                    <TableCell>شماره نوبت</TableCell>
                    <TableCell>روش / درگاه</TableCell>
                    <TableCell>مبلغ (تومان)</TableCell>
                    <TableCell>مبلغ (ریال)</TableCell>
                    <TableCell>وضعیت</TableCell>
                    <TableCell>شناسه مرجع بانکی</TableCell>
                    <TableCell>تاریخ و ساعت</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {transactions.map((tx) => (
                    <TableRow key={tx.intent_id}>
                      <TableCell sx={{ fontWeight: "bold", fontFamily: "monospace" }}>
                        {tx.payment_reference || "—"}
                      </TableCell>
                      <TableCell sx={{ fontFamily: "monospace" }}>
                        {tx.booking_number || "—"}
                      </TableCell>
                      <TableCell>
                        {GATEWAY_LABELS[tx.gateway] ?? tx.gateway}
                      </TableCell>
                      <TableCell sx={{ fontWeight: "bold" }}>
                        {Math.floor(Number(tx.amount_minor || 0) / 10).toLocaleString("fa-IR")}
                      </TableCell>
                      <TableCell>
                        {Number(tx.amount_minor || 0).toLocaleString("fa-IR")}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={TX_STATUS_LABELS[tx.status] ?? tx.status}
                          color={TX_STATUS_COLORS[tx.status] ?? "default"}
                          size="small"
                        />
                      </TableCell>
                      <TableCell sx={{ fontSize: 12, color: "text.secondary" }}>
                        {tx.transaction_reference ?? tx.authority ?? "—"}
                      </TableCell>
                      <TableCell sx={{ fontSize: 12 }}>
                        {tx.created_at
                          ? new Date(tx.created_at).toLocaleString("fa-IR")
                          : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                  {transactions.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 3 }}>
                        <Typography variant="body2" color="text.secondary">
                          تراکنشی با مشخصات مورد نظر یافت نشد.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </>
      ) : tab === "payouts" ? (
        <>
          <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
            <TextField
              select
              label="وضعیت پرداخت"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              sx={{ minWidth: 180 }}
            >
              <MenuItem value="">همه</MenuItem>
              {Object.keys(PAYOUT_LABELS).map((s) => (
                <MenuItem key={s} value={s}>
                  {PAYOUT_LABELS[s]}
                </MenuItem>
              ))}
            </TextField>
          </Stack>

          {payoutsQ.isLoading ? (
            <Typography>در حال بارگذاری…</Typography>
          ) : payoutsQ.isError ? (
            <Alert severity="error">
              {normalizeApiError(payoutsQ.error).message}
            </Alert>
          ) : (
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>ارائه‌دهنده</TableCell>
                    <TableCell>مبلغ (ریال)</TableCell>
                    <TableCell>وضعیت</TableCell>
                    <TableCell>دلیل توقف</TableCell>
                    <TableCell>مرجع پرداخت</TableCell>
                    {canManage ? <TableCell>عملیات</TableCell> : null}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {payouts.map((p) => (
                    <TableRow key={p.payout_id}>
                      <TableCell>{p.provider_user_id?.slice(0, 8)}</TableCell>
                      <TableCell>{Number(p.amount_minor).toLocaleString("fa-IR")}</TableCell>
                      <TableCell>
                        <Chip
                          label={PAYOUT_LABELS[p.status] ?? p.status}
                          color={PAYOUT_COLORS[p.status] ?? "default"}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>{p.hold_reason ?? "—"}</TableCell>
                      <TableCell>{p.payment_reference ?? "—"}</TableCell>
                      {canManage ? (
                        <TableCell>
                          <Stack direction="row" spacing={1}>
                            {p.status === "ELIGIBLE" ? (
                              <Button
                                size="small"
                                variant="outlined"
                                onClick={() => processMutation.mutate(p.payout_id)}
                                disabled={processMutation.isPending}
                              >
                                آغاز پرداخت
                              </Button>
                            ) : null}
                            {p.status === "PROCESSING" ? (
                              <>
                                <TextField
                                  size="small"
                                  label="مرجع پرداخت"
                                  value={confirmRef}
                                  onChange={(e) => setConfirmRef(e.target.value)}
                                />
                                <TextField
                                  size="small"
                                  label="دلیل"
                                  value={confirmReason}
                                  onChange={(e) => setConfirmReason(e.target.value)}
                                />
                                <Button
                                  size="small"
                                  variant="contained"
                                  onClick={() => confirmMutation.mutate(p.payout_id)}
                                  disabled={
                                    confirmMutation.isPending ||
                                    !confirmRef ||
                                    !confirmReason
                                  }
                                >
                                  تأیید پرداخت
                                </Button>
                              </>
                            ) : null}
                            {p.status === "ON_HOLD" ? (
                              <Button
                                size="small"
                                variant="outlined"
                                onClick={() => releaseMutation.mutate(p.payout_id)}
                                disabled={releaseMutation.isPending}
                              >
                                آزادسازی
                              </Button>
                            ) : null}
                          </Stack>
                        </TableCell>
                      ) : null}
                    </TableRow>
                  ))}
                  {payouts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6}>پرداختی یافت نشد</TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </>
      ) : (
        <>
          {commissionsQ.isLoading ? (
            <Typography>در حال بارگذاری…</Typography>
          ) : commissionsQ.isError ? (
            <Alert severity="error">
              {normalizeApiError(commissionsQ.error).message}
            </Alert>
          ) : (
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>ارائه‌دهنده</TableCell>
                    <TableCell>کمیسیون (ریال)</TableCell>
                    <TableCell>سهم ارائه‌دهنده (ریال)</TableCell>
                    <TableCell>نرخ (bps)</TableCell>
                    <TableCell>در انتظار تصمیم سهم</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {commissions.map((c) => (
                    <TableRow key={c.commission_id}>
                      <TableCell>{c.provider_user_id?.slice(0, 8)}</TableCell>
                      <TableCell>{Number(c.amount_minor).toLocaleString("fa-IR")}</TableCell>
                      <TableCell>{Number(c.provider_share_minor).toLocaleString("fa-IR")}</TableCell>
                      <TableCell>{c.commission_bps}</TableCell>
                      <TableCell>{c.share_decision_pending ? "بله" : "خیر"}</TableCell>
                    </TableRow>
                  ))}
                  {commissions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5}>کمیسیونی یافت نشد</TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </>
      )}
    </Box>
  );
}
