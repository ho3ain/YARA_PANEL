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

import { careMatchingApi } from "../../api/safetyMatchingApi";
import { normalizeApiError } from "../../api/http";
import { usePermission } from "../../auth/access";

const PROVIDER_LABELS = {
  doctor: "پزشک (سیاست مجزا)",
  pharmacist: "داروساز (سیاست مجزا)",
};

export default function MatchingOperationsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("policies");
  const [feedback, setFeedback] = useState(null);
  const [selectedRequestId, setSelectedRequestId] = useState(null);

  const [policyType, setPolicyType] = useState("doctor");
  const [offerTtl, setOfferTtl] = useState(15);
  const [patientTtl, setPatientTtl] = useState(10);
  const [maxAttempts, setMaxAttempts] = useState(5);
  const [shortlistSize, setShortlistSize] = useState(5);

  const canManagePolicy = usePermission("matching.policy.manage");
  const canManageOps = usePermission("matching.operations.manage");

  const policiesQ = useQuery({
    queryKey: ["matching", "policies"],
    queryFn: () => careMatchingApi.listPolicies(),
  });

  const requestsQ = useQuery({
    queryKey: ["matching", "careRequests"],
    queryFn: () => careMatchingApi.listCareRequests(),
    enabled: tab === "requests",
  });

  const activeRequestsQ = useQuery({
    queryKey: ["matching", "activeRequests"],
    queryFn: () => careMatchingApi.listActiveRequests(),
    enabled: tab === "active",
  });

  const traceQ = useQuery({
    queryKey: ["matching", "trace", selectedRequestId],
    queryFn: () => careMatchingApi.getOpsTrace(selectedRequestId),
    enabled: Boolean(selectedRequestId) && tab === "requests",
  });

  const outboxQ = useQuery({
    queryKey: ["matching", "outbox"],
    queryFn: () => careMatchingApi.listOutbox({ limit: 50 }),
    enabled: tab === "outbox",
  });

  const runAction = useMutation({
    mutationFn: (fn) => fn(),
    onSuccess: (res) => {
      const swept =
        typeof res?.expired_offers === "number"
          ? res.expired_offers + (res.expired_confirmations ?? 0)
          : null;
      setFeedback({
        severity: "success",
        message:
          swept !== null
            ? `عملیات تکمیل شد (${swept} پیشنهاد یا تأیید منقضی پردازش شد).`
            : "عملیات با موفقیت ثبت شد.",
      });
      queryClient.invalidateQueries({ queryKey: ["matching"] });
    },
    onError: (err) => {
      const n = normalizeApiError(err);
      setFeedback({ severity: "error", message: n.message });
    },
  });

  const handleSavePolicy = (e) => {
    e.preventDefault();
    runAction.mutate(() =>
      careMatchingApi.updatePolicy({
        provider_type: policyType,
        country_code: "IR",
        config: {
          offer_ttl_minutes: Number(offerTtl),
          patient_confirm_ttl_minutes: Number(patientTtl),
          max_sequential_attempts: Number(maxAttempts),
          shortlist_max_size: Number(shortlistSize),
        },
      }),
    );
  };

  return (
    <Box sx={{ p: 2 }}>
      <Stack spacing={2}>
        <Box>
          <Typography variant="h5" fontWeight={700}>
            مدیریت موتور تطبیق بالینی و عملیات (Phase 3 Care Matching)
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            تخصیص ترتیبی تک‌پیشنهاد هم‌زمان (Sequential Allocation)، سیاست‌های مجزای پزشک و داروساز در ایران، و ردیابی ۴ مرحله‌ای توضیح‌پذیر.
          </Typography>
        </Box>

        {feedback && (
          <Alert severity={feedback.severity} onClose={() => setFeedback(null)}>
            {feedback.message}
          </Alert>
        )}

        <Paper variant="outlined">
          <Tabs value={tab} onChange={(_, v) => setTab(v)}>
            <Tab value="policies" label="سیاست‌های تطبیق (پزشک / داروساز)" />
            <Tab value="requests" label="درخواست‌ها و توضیح‌پذیری ۴ مرحله" />
            <Tab value="active" label="درخواست‌های فعال (عملیاتی)" />
            <Tab value="outbox" label="زمان‌بندی و Domain Outbox" />
          </Tabs>
        </Paper>

        {tab === "policies" && (
          <Stack spacing={2}>
            {canManagePolicy && (
              <Paper variant="outlined" sx={{ p: 2 }} component="form" onSubmit={handleSavePolicy}>
                <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                  انتشار نسخه جدید سیاست تطبیق ایران (قطعی بدون AI)
                </Typography>
                <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} sx={{ mt: 1 }}>
                  <TextField
                    select
                    size="small"
                    label="گروه ارائه‌دهنده"
                    value={policyType}
                    onChange={(e) => setPolicyType(e.target.value)}
                    sx={{ minWidth: 200 }}
                  >
                    <MenuItem value="doctor">پزشک (doctor)</MenuItem>
                    <MenuItem value="pharmacist">داروساز (pharmacist)</MenuItem>
                  </TextField>
                  <TextField
                    type="number"
                    size="small"
                    label="مهلت پاسخ متخصص (دقیقه)"
                    value={offerTtl}
                    onChange={(e) => setOfferTtl(e.target.value)}
                  />
                  <TextField
                    type="number"
                    size="small"
                    label="مهلت تأیید بیمار (دقیقه)"
                    value={patientTtl}
                    onChange={(e) => setPatientTtl(e.target.value)}
                  />
                  <TextField
                    type="number"
                    size="small"
                    label="حداکثر تلاش ترتیبی"
                    value={maxAttempts}
                    onChange={(e) => setMaxAttempts(e.target.value)}
                  />
                  <TextField
                    type="number"
                    size="small"
                    label="حداکثر Shortlist"
                    value={shortlistSize}
                    onChange={(e) => setShortlistSize(e.target.value)}
                  />
                  <Button type="submit" variant="contained" disabled={runAction.isPending}>
                    ثبت نسخه سیاست
                  </Button>
                </Stack>
              </Paper>
            )}

            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>گروه</TableCell>
                    <TableCell>کلید و نسخه</TableCell>
                    <TableCell>قلمرو</TableCell>
                    <TableCell>استراتژی تخصیص</TableCell>
                    <TableCell>TTL پاسخ / تأیید</TableCell>
                    <TableCell>وزن‌های امتیازدهی</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(policiesQ.data ?? []).map((p) => {
                    const cfg = p.config ?? {};
                    const weights = cfg.weights ?? {};
                    return (
                      <TableRow key={p.policy_id}>
                        <TableCell>{PROVIDER_LABELS[p.provider_type] ?? p.provider_type}</TableCell>
                        <TableCell>
                          {p.policy_key} (v{p.version})
                        </TableCell>
                        <TableCell>{p.country_code}</TableCell>
                        <TableCell>
                          <Chip size="small" color="primary" label={p.allocation_mode} />
                        </TableCell>
                        <TableCell>
                          {cfg.offer_ttl_minutes ?? "—"} / {cfg.patient_confirm_ttl_minutes ?? "—"} دقیقه
                        </TableCell>
                        <TableCell>
                          تخصص {weights.specialty_match_weight ?? weights.clinical ?? "—"} · صلاحیت{" "}
                          {weights.qualification_match_weight ?? "—"} · تداوم{" "}
                          {weights.continuity_weight ?? "—"} · دسترسی{" "}
                          {weights.availability_immediacy_weight ?? weights.operational ?? "—"} · تعادل بار{" "}
                          {weights.load_balance_weight ?? "—"} · زبان{" "}
                          {weights.preference_language_weight ?? weights.preference ?? "—"}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Stack>
        )}

        {tab === "requests" && (
          <Stack spacing={2}>
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>شماره درخواست</TableCell>
                    <TableCell>حالت جریان</TableCell>
                    <TableCell>وضعیت درخواست</TableCell>
                    <TableCell>مسیر ایمنی</TableCell>
                    <TableCell>ردیابی</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(requestsQ.data ?? []).map((r) => (
                    <TableRow key={r.care_request_id}>
                      <TableCell>{r.request_number ?? r.care_request_id.slice(0, 8) + "…"}</TableCell>
                      <TableCell>{r.request_mode}</TableCell>
                      <TableCell>
                        <Chip size="small" label={r.status} />
                      </TableCell>
                      <TableCell>{r.safety_routing_path || "در انتظار"}</TableCell>
                      <TableCell>
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => setSelectedRequestId(r.care_request_id)}
                        >
                          مشاهده توضیح‌پذیری
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {!requestsQ.isLoading && (requestsQ.data ?? []).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} align="center">
                        درخواستی ثبت نشده است.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            {selectedRequestId && traceQ.data && (
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Typography variant="subtitle1" fontWeight={600}>
                  جزئیات توضیح‌پذیری ۴ مرحله‌ای برای درخواست {selectedRequestId.slice(0, 8)}…
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ my: 1 }}>
                  تعداد اجراها: {(traceQ.data.matching_runs ?? []).length} | پیشنهادهای ترتیبی:{" "}
                  {(traceQ.data.offers ?? []).length} | تخصیص نهایی:{" "}
                  {(traceQ.data.assignments ?? []).length}
                </Typography>
                <TableContainer component={Paper} variant="outlined" sx={{ mt: 1 }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>رتبه</TableCell>
                        <TableCell>متخصص</TableCell>
                        <TableCell>مرحله</TableCell>
                        <TableCell>واجدشرایط</TableCell>
                        <TableCell>علل رد (Disqualification)</TableCell>
                        <TableCell>امتیاز کل</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {(traceQ.data.candidates ?? []).map((c) => (
                        <TableRow key={c.candidate_id}>
                          <TableCell>{c.rank_position ?? "—"}</TableCell>
                          <TableCell>
                            {c.provider_type} ({c.provider_user_id.slice(0, 8)}…)
                          </TableCell>
                          <TableCell>{c.stage_reached ?? "—"}</TableCell>
                          <TableCell>
                            <Chip
                              size="small"
                              color={c.eligible ? "success" : "error"}
                              label={c.eligible ? "واجد شرایط" : "ردشده"}
                            />
                          </TableCell>
                          <TableCell>
                            {(c.disqualification_codes ?? c.disqualification_reasons ?? []).join("، ") || "—"}
                          </TableCell>
                          <TableCell>{c.total_score ?? "—"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            )}
          </Stack>
        )}

        {tab === "active" && (
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              درخواست‌های در وضعیت‌های فعال تطبیق (آماده، در حال تطبیق، در انتظار پاسخ متخصص/بیمار، بررسی فوری).
            </Typography>
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>شماره درخواست</TableCell>
                    <TableCell>حالت جریان</TableCell>
                    <TableCell>وضعیت</TableCell>
                    <TableCell>مسیر ایمنی</TableCell>
                    <TableCell>زمان ایجاد</TableCell>
                    <TableCell>ردیابی</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(activeRequestsQ.data ?? []).map((r) => (
                    <TableRow key={r.care_request_id}>
                      <TableCell>{r.request_number ?? r.care_request_id.slice(0, 8) + "…"}</TableCell>
                      <TableCell>{r.request_mode}</TableCell>
                      <TableCell>
                        <Chip size="small" color="warning" label={r.status} />
                      </TableCell>
                      <TableCell>{r.safety_routing_path || "در انتظار"}</TableCell>
                      <TableCell>
                        {r.created_at ? new Date(r.created_at).toLocaleString("fa-IR") : "—"}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => {
                            setSelectedRequestId(r.care_request_id);
                            setTab("requests");
                          }}
                        >
                          مشاهده توضیح‌پذیری
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {!activeRequestsQ.isLoading && (activeRequestsQ.data ?? []).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} align="center">
                        درخواست فعالی وجود ندارد.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Stack>
        )}

        {tab === "outbox" && (
          <Stack spacing={2}>
            {canManageOps && (
              <Stack direction="row" spacing={1.5}>
                <Button
                  variant="contained"
                  onClick={() => runAction.mutate(() => careMatchingApi.sweepExpiredOffers())}
                >
                  بررسی پیشنهادهای منقضی و تخصیص بعدی (Sweep)
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => runAction.mutate(() => careMatchingApi.dispatchOutbox())}
                >
                  ارسال صف Domain Outbox
                </Button>
              </Stack>
            )}
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>نوع رویداد</TableCell>
                    <TableCell>موجودیت</TableCell>
                    <TableCell>وضعیت تحویل</TableCell>
                    <TableCell>تلاش</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(outboxQ.data ?? []).map((ev) => (
                    <TableRow key={ev.outbox_id}>
                      <TableCell>{ev.event_type}</TableCell>
                      <TableCell>
                        {ev.aggregate_type} ({ev.aggregate_id?.slice(0, 8)}…)
                      </TableCell>
                      <TableCell>{ev.status}</TableCell>
                      <TableCell>{ev.attempts}</TableCell>
                    </TableRow>
                  ))}
                  {!outboxQ.isLoading && (outboxQ.data ?? []).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} align="center">
                        رویدادی در صف Outbox نیست.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Stack>
        )}
      </Stack>
    </Box>
  );
}
