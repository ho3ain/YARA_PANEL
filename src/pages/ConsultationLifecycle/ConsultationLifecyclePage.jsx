/**
 * PANEL — consolidated consultation lifecycle operations.
 *
 * One honest surface for BOTH workspaces:
 *  - pharmacy: provider queue, server-owned policy, chat start, structured
 *    end request and behaviour report;
 *  - admin: pending end requests, structured end-reason report, appeals with
 *    four review outcomes, four-axis surveys, behaviour reports with four
 *    resolutions, financial report, settlement runs and the server-clock sweep.
 *
 * Every row comes from a REAL backend endpoint. No row is optimistically
 * added; a denied request is rendered as 403, never as an empty table.
 */

import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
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

import {
  adminEndReasonReport,
  adminLifecycleAppeals,
  adminLifecycleEndRequests,
  adminLifecycleFinancialReport,
  adminLifecycleReports,
  adminLifecycleSettlements,
  adminLifecycleSurveys,
  adminLifecyclePolicy,
  confirmLifecycleSettlement,
  providerLifecyclePolicy,
  providerLifecycleQueue,
  providerLifecycleReport,
  requestLifecycleEnd,
  resolveLifecycleReport,
  reviewLifecycleAppeal,
  runLifecycleSweep,
  startLifecycleChat,
} from "../../api/consultationLifecycleApi";
import CaseClinicalSharingPanel from "../../components/consultation/CaseClinicalSharingPanel";

const END_REASONS = [
  "ANSWERED",
  "IN_PERSON_VISIT",
  "OUT_OF_SCOPE",
  "REFERRED_SPECIALIST",
  "MORE_EXAMINATION",
  "PATIENT_INACTIVE",
  "OTHER",
];

const APPEAL_OUTCOMES = [
  "CONFIRMED_FULL",
  "CONFIRMED_PARTIAL",
  "REJECTED",
  "NEEDS_MORE_INFO",
];

const REPORT_RESOLUTIONS = [
  "NO_ACTION",
  "WARNING",
  "TEMPORARY_RESTRICTION",
  "SUSPENSION",
];

const REPORT_REASONS = [
  "INSULT_OR_DISRESPECT",
  "ADVERTISING_OR_SPAM",
  "IRRELEVANT_OR_HARASSMENT",
  "INAPPROPRIATE_INFORMATION",
  "THREAT_OR_ABUSE",
  "OTHER",
];

const LABELS = {
  acceptance_due_minutes: "مهلت پذیرش (دقیقه)",
  response_due_minutes: "مهلت پاسخ (دقیقه)",
  chat_duration_hours: "مدت گفتگو (ساعت)",
  chat_warning_minutes: "اعلان پیش از پایان (دقیقه)",
  record_access_hours: "دسترسی به سوابق (ساعت)",
  appeal_window_hours: "مهلت اعتراض (ساعت)",
  settlement_calendar_days: "روزهای تقویم تسویه",
  doctor_enabled: "مشاوره پزشک فعال",
  doctor_fee_minor: "حق الزحمه پزشک",
  provider_platform_share: "سهم پلتفرم / متخصص",
  minimum_initial_top_up_minor: "حداقل شارژ اولیه",
  initial_gift_credit_minor: "اعتبار هدیه اولیه",
  time_source: "منبع زمان",
};

function cell(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (value === true) return "بله";
  if (value === false) return "خیر";
  if (Array.isArray(value)) return value.join(" / ");
  if (value instanceof Date) return value.toLocaleString("fa-IR");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function DataTable({ rows, columns, empty = "ردیفی اعلام نشده است" }) {
  const items = Array.isArray(rows) ? rows : [];
  if (!items.length) {
    return (
      <Alert severity="info" sx={{ mt: 2 }}>
        {empty}
      </Alert>
    );
  }
  return (
    <TableContainer component={Paper} variant="outlined" sx={{ mt: 2 }}>
      <Table size="small">
        <TableHead>
          <TableRow>
            {columns.map(([key, label]) => (
              <TableCell key={key} sx={{ fontWeight: 700 }}>{label}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((row, index) => (
            <TableRow key={row.case_id ?? row.end_request_id ?? row.appeal_id ?? row.report_id ?? row.run_id ?? row.earning_id ?? index}>
              {columns.map(([key]) => (
                <TableCell key={key}>{cell(row[key])}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function QueryState({ query, children }) {
  if (query.isPending) return <CircularProgress size={24} sx={{ mt: 2 }} />;
  if (query.isError) {
    const status = query.error?.status;
    return (
      <Alert severity={status === 403 ? "warning" : "error"} sx={{ mt: 2 }}>
        {status === 403
          ? "مجاز نیستید — سرور دسترسی به این بخش را رد کرد."
          : `خطای سرور (${status ?? "نامشخص"})؛ داده‌ای نمایش داده نمی‌شود.`}
      </Alert>
    );
  }
  return children;
}

function PolicyCard({ policy, title }) {
  const data = policy?.data ?? {};
  return (
    <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
      <Typography variant="subtitle1" gutterBottom>{title}</Typography>
      <Typography variant="body2" color="text.secondary" gutterBottom>
        مقادیر زیر از سیاست فعال سرور خوانده شدهاند؛ هیچ عددی در پنل ساخته نشده است.
      </Typography>
      <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 1 }}>
        {Object.entries(LABELS).map(([key, label]) => (
          <Chip
            key={key}
            size="small"
            label={`${label}: ${cell(data[key])}`}
            variant="outlined"
          />
        ))}
      </Stack>
      {data.doctor_enabled === false ? (
        <Alert severity="info" sx={{ mt: 2 }}>
          ساختار مشاوره پزشک آماده اما غیرفعال است؛ هیچ جریان فعالی برای پزشک ارائه نمیشود.
        </Alert>
      ) : null}
      {data.provider_platform_share === null || data.provider_platform_share === undefined ? (
        <Alert severity="warning" sx={{ mt: 1 }}>
          سهم پلتفرم و متخصص هنوز تعیین نشده است؛ تسویه تا تصمیم مالک مسدود میماند.
        </Alert>
      ) : null}
    </Paper>
  );
}

export default function ConsultationLifecyclePage({ mode = "admin" }) {
  const qc = useQueryClient();
  const isAdmin = mode === "admin";
  const [tab, setTab] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [endForm, setEndForm] = useState({ caseId: "", reasonCode: "ANSWERED", note: "" });
  const [reportForm, setReportForm] = useState({ caseId: "", reportedUserId: "", reasonCode: "INSULT_OR_DISRESPECT", freeText: "" });
  const [appealForm, setAppealForm] = useState({ appealId: "", outcome: "REJECTED", reviewNotes: "" });
  const [reportReview, setReportReview] = useState({ reportId: "", resolution: "NO_ACTION", note: "" });
  const [settlementForm, setSettlementForm] = useState({ runId: "", paymentReference: "" });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["consultation-lifecycle"] });
  const onSuccess = (message) => {
    setFeedback({ severity: "success", message });
    invalidate();
  };
  const onError = (error) => {
    setFeedback({
      severity: "error",
      message: `درخواست توسط سرور رد شد (${error?.status ?? "خطا"})؛ تغییری اعمال نشد.`,
    });
  };

  const policy = useQuery({
    queryKey: ["consultation-lifecycle", "policy", mode],
    queryFn: isAdmin ? adminLifecyclePolicy : providerLifecyclePolicy,
  });
  const queue = useQuery({
    queryKey: ["consultation-lifecycle", "provider-queue"],
    queryFn: () => providerLifecycleQueue(),
    enabled: !isAdmin,
  });
  const endRequests = useQuery({
    queryKey: ["consultation-lifecycle", "end-requests"],
    queryFn: adminLifecycleEndRequests,
    enabled: isAdmin,
  });
  const endReasons = useQuery({
    queryKey: ["consultation-lifecycle", "end-reasons"],
    queryFn: () => adminEndReasonReport(),
    enabled: isAdmin,
  });
  const appeals = useQuery({
    queryKey: ["consultation-lifecycle", "appeals"],
    queryFn: adminLifecycleAppeals,
    enabled: isAdmin,
  });
  const surveys = useQuery({
    queryKey: ["consultation-lifecycle", "surveys"],
    queryFn: adminLifecycleSurveys,
    enabled: isAdmin,
  });
  const reports = useQuery({
    queryKey: ["consultation-lifecycle", "reports"],
    queryFn: adminLifecycleReports,
    enabled: isAdmin,
  });
  const financial = useQuery({
    queryKey: ["consultation-lifecycle", "financial"],
    queryFn: adminLifecycleFinancialReport,
    enabled: isAdmin,
  });
  const settlements = useQuery({
    queryKey: ["consultation-lifecycle", "settlements"],
    queryFn: adminLifecycleSettlements,
    enabled: isAdmin,
  });

  const startChat = useMutation({
    mutationFn: startLifecycleChat,
    onSuccess: () => onSuccess("شروع گفتگو توسط سرور ثبت شد."),
    onError,
  });
  const requestEnd = useMutation({
    mutationFn: ({ caseId, reasonCode, note }) =>
      requestLifecycleEnd(caseId, { caseId, reasonCode, note: note || undefined }),
    onSuccess: () => onSuccess("درخواست پایان با دلیل ساختاریافته ثبت شد."),
    onError,
  });
  const providerReport = useMutation({
    mutationFn: ({ caseId, reportedUserId, reasonCode, freeText }) =>
      providerLifecycleReport(caseId, {
        caseId,
        reportedUserId,
        reasonCode,
        freeText: freeText || undefined,
      }),
    onSuccess: () => onSuccess("گزارش رفتار نامناسب ثبت شد."),
    onError,
  });
  const reviewAppeal = useMutation({
    mutationFn: ({ appealId, outcome, reviewNotes }) =>
      reviewLifecycleAppeal(appealId, {
        outcome,
        reviewNotes: reviewNotes || undefined,
      }),
    onSuccess: () => onSuccess("نتیجه بررسی اعتراض ثبت شد."),
    onError,
  });
  const resolveReport = useMutation({
    mutationFn: ({ reportId, resolution, note }) =>
      resolveLifecycleReport(reportId, { resolution, note: note || undefined }),
    onSuccess: () => onSuccess("نتیجه بررسی گزارش ثبت شد."),
    onError,
  });
  const confirmSettlement = useMutation({
    mutationFn: confirmLifecycleSettlement,
    onSuccess: () => onSuccess("تأیید پرداخت تسویه توسط سرور ثبت شد."),
    onError,
  });
  const sweep = useMutation({
    mutationFn: runLifecycleSweep,
    onSuccess: (data) => onSuccess(`پویش سرور انجام شد: ${JSON.stringify(data)}`),
    onError,
  });

  const adminTabs = [
    "سیاست و پویش",
    "درخواستهای پایان",
    "گزارش دلایل پایان",
    "اعتراضها",
    "نظرسنجیها",
    "گزارشهای رفتار",
    "گزارش مالی",
    "تسویهها",
  ];

  return (
    <Box dir="rtl">
      <Typography variant="h5" gutterBottom>
        {isAdmin ? "چرخه مشاوره — مدیریت" : "صف مشاوره — داروساز"}
      </Typography>
      <Typography variant="body2" color="text.secondary" gutterBottom>
        وضعیتها، زمانها و تصمیمها فقط از سرور خوانده میشوند. اعلانها تا تأیید قالب و زبان،
        بهصورت «در انتظار تأیید» باقی میمانند و ارسال شبیهسازی نمیشود.
      </Typography>

      {feedback ? (
        <Alert severity={feedback.severity} sx={{ mb: 2 }} onClose={() => setFeedback(null)}>
          {feedback.message}
        </Alert>
      ) : null}

      <PolicyCard policy={policy} title={isAdmin ? "سیاست فعال مدیریت" : "سیاست فعال متخصص"} />

      {!isAdmin ? (
        <>
          <Typography variant="h6" gutterBottom>صف واقعی متخصص</Typography>
          <QueryState query={queue}>
            <DataTable
              rows={queue.data?.items}
              columns={[
                ["case_id", "شناسه پرونده"],
                ["case_number", "شماره پرونده"],
                ["status", "وضعیت"],
                ["acceptance_due_at", "مهلت پذیرش"],
                ["chat_expires_at", "پایان گفتگو"],
                ["response_cycle_due_at", "مهلت پاسخ"],
              ]}
            />
          </QueryState>

          <Paper variant="outlined" sx={{ p: 2, mt: 2 }}>
            <Typography variant="subtitle1" gutterBottom>اقدامات متخصص</Typography>
            <Stack direction={{ xs: "column", md: "row" }} gap={2} flexWrap="wrap">
              <TextField
                label="شناسه پرونده"
                value={endForm.caseId}
                onChange={(e) => setEndForm((s) => ({ ...s, caseId: e.target.value }))}
                size="small"
              />
              <FormControl size="small" sx={{ minWidth: 180 }}>
                <InputLabel>دلیل پایان</InputLabel>
                <Select
                  value={endForm.reasonCode}
                  label="دلیل پایان"
                  onChange={(e) => setEndForm((s) => ({ ...s, reasonCode: e.target.value }))}
                >
                  {END_REASONS.map((reason) => <MenuItem key={reason} value={reason}>{reason}</MenuItem>)}
                </Select>
              </FormControl>
              <TextField
                label="توضیح اختیاری"
                value={endForm.note}
                onChange={(e) => setEndForm((s) => ({ ...s, note: e.target.value }))}
                size="small"
              />
              <Button
                variant="contained"
                disabled={!endForm.caseId || requestEnd.isPending}
                onClick={() => requestEnd.mutate(endForm)}
              >
                ثبت درخواست پایان
              </Button>
              <Button
                variant="outlined"
                disabled={!endForm.caseId || startChat.isPending}
                onClick={() => startChat.mutate(endForm.caseId)}
              >
                شروع گفتگو
              </Button>
            </Stack>
            <Stack direction={{ xs: "column", md: "row" }} gap={2} flexWrap="wrap" sx={{ mt: 2 }}>
              <TextField
                label="شناسه پرونده گزارش"
                value={reportForm.caseId}
                onChange={(e) => setReportForm((s) => ({ ...s, caseId: e.target.value }))}
                size="small"
              />
              <TextField
                label="شناسه کاربر گزارششده"
                value={reportForm.reportedUserId}
                onChange={(e) => setReportForm((s) => ({ ...s, reportedUserId: e.target.value }))}
                size="small"
              />
              <FormControl size="small" sx={{ minWidth: 180 }}>
                <InputLabel>دلیل گزارش</InputLabel>
                <Select
                  value={reportForm.reasonCode}
                  label="دلیل گزارش"
                  onChange={(e) => setReportForm((s) => ({ ...s, reasonCode: e.target.value }))}
                >
                  {REPORT_REASONS.map((reason) => <MenuItem key={reason} value={reason}>{reason}</MenuItem>)}
                </Select>
              </FormControl>
              <TextField
                label="توضیح اختیاری"
                value={reportForm.freeText}
                onChange={(e) => setReportForm((s) => ({ ...s, freeText: e.target.value }))}
                size="small"
              />
              <Button
                variant="outlined"
                disabled={!reportForm.caseId || !reportForm.reportedUserId || providerReport.isPending}
                onClick={() => providerReport.mutate(reportForm)}
              >
                ثبت گزارش رفتار
              </Button>
            </Stack>
          </Paper>
          <CaseClinicalSharingPanel caseId={endForm.caseId} />
        </>
      ) : (
        <>
          <Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" scrollButtons="auto" sx={{ mb: 2 }}>
            {adminTabs.map((label) => <Tab key={label} label={label} />)}
          </Tabs>

          {tab === 0 ? (
            <Paper variant="outlined" sx={{ p: 2 }}>
              <Typography variant="subtitle1" gutterBottom>پویش سرور</Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                پویش فقط با ساعت سرور اجرا میشود و هیچ زمانی از مرورگر دریافت نمیکند.
              </Typography>
              <Button variant="contained" disabled={sweep.isPending} onClick={() => sweep.mutate()}>
                اجرای پویش
              </Button>
              {sweep.data ? (
                <Alert severity="info" sx={{ mt: 2 }}>
                  نتیجه پویش: {JSON.stringify(sweep.data)}
                </Alert>
              ) : null}
            </Paper>
          ) : null}

          {tab === 1 ? (
            <QueryState query={endRequests}>
              <DataTable
                rows={endRequests.data?.items}
                columns={[
                  ["end_request_id", "شناسه درخواست"],
                  ["case_id", "پرونده"],
                  ["reason_code", "دلیل"],
                  ["status", "وضعیت"],
                  ["patient_response", "پاسخ بیمار"],
                  ["created_at", "زمان ثبت"],
                ]}
              />
            </QueryState>
          ) : null}

          {tab === 2 ? (
            <QueryState query={endReasons}>
              <DataTable
                rows={endReasons.data?.items}
                columns={[["reason_code", "دلیل"], ["count", "تعداد"]]}
              />
            </QueryState>
          ) : null}

          {tab === 3 ? (
            <>
              <QueryState query={appeals}>
                <DataTable
                  rows={appeals.data?.items}
                  columns={[
                    ["appeal_id", "شناسه اعتراض"],
                    ["case_id", "پرونده"],
                    ["reason_code", "دلیل"],
                    ["status", "وضعیت"],
                    ["outcome", "نتیجه"],
                    ["created_at", "زمان ثبت"],
                  ]}
                />
              </QueryState>
              <Paper variant="outlined" sx={{ p: 2, mt: 2 }}>
                <Typography variant="subtitle1" gutterBottom>بررسی اعتراض</Typography>
                <Stack direction={{ xs: "column", md: "row" }} gap={2} flexWrap="wrap">
                  <TextField
                    label="شناسه اعتراض"
                    value={appealForm.appealId}
                    onChange={(e) => setAppealForm((s) => ({ ...s, appealId: e.target.value }))}
                    size="small"
                  />
                  <FormControl size="small" sx={{ minWidth: 200 }}>
                    <InputLabel>نتیجه</InputLabel>
                    <Select
                      value={appealForm.outcome}
                      label="نتیجه"
                      onChange={(e) => setAppealForm((s) => ({ ...s, outcome: e.target.value }))}
                    >
                      {APPEAL_OUTCOMES.map((outcome) => <MenuItem key={outcome} value={outcome}>{outcome}</MenuItem>)}
                    </Select>
                  </FormControl>
                  <TextField
                    label="یادداشت بررسی"
                    value={appealForm.reviewNotes}
                    onChange={(e) => setAppealForm((s) => ({ ...s, reviewNotes: e.target.value }))}
                    size="small"
                  />
                  <Button
                    variant="contained"
                    disabled={!appealForm.appealId || reviewAppeal.isPending}
                    onClick={() => reviewAppeal.mutate(appealForm)}
                  >
                    ثبت نتیجه
                  </Button>
                </Stack>
              </Paper>
            </>
          ) : null}

          {tab === 4 ? (
            <QueryState query={surveys}>
              <DataTable
                rows={surveys.data?.items}
                columns={[
                  ["survey_id", "شناسه"],
                  ["case_id", "پرونده"],
                  ["overall_rating", "رضایت کلی"],
                  ["response_speed_rating", "سرعت پاسخ"],
                  ["behavior_rating", "رفتار"],
                  ["usefulness_rating", "مفید بودن"],
                  ["created_at", "زمان ثبت"],
                ]}
              />
            </QueryState>
          ) : null}

          {tab === 5 ? (
            <>
              <QueryState query={reports}>
                <DataTable
                  rows={reports.data?.items}
                  columns={[
                    ["report_id", "شناسه"],
                    ["case_id", "پرونده"],
                    ["reporter_role", "نقش گزارشدهنده"],
                    ["reason_code", "دلیل"],
                    ["status", "وضعیت"],
                    ["resolution", "نتیجه"],
                    ["created_at", "زمان ثبت"],
                  ]}
                />
              </QueryState>
              <Paper variant="outlined" sx={{ p: 2, mt: 2 }}>
                <Typography variant="subtitle1" gutterBottom>بررسی گزارش رفتار</Typography>
                <Stack direction={{ xs: "column", md: "row" }} gap={2} flexWrap="wrap">
                  <TextField
                    label="شناسه گزارش"
                    value={reportReview.reportId}
                    onChange={(e) => setReportReview((s) => ({ ...s, reportId: e.target.value }))}
                    size="small"
                  />
                  <FormControl size="small" sx={{ minWidth: 200 }}>
                    <InputLabel>نتیجه</InputLabel>
                    <Select
                      value={reportReview.resolution}
                      label="نتیجه"
                      onChange={(e) => setReportReview((s) => ({ ...s, resolution: e.target.value }))}
                    >
                      {REPORT_RESOLUTIONS.map((resolution) => <MenuItem key={resolution} value={resolution}>{resolution}</MenuItem>)}
                    </Select>
                  </FormControl>
                  <TextField
                    label="یادداشت"
                    value={reportReview.note}
                    onChange={(e) => setReportReview((s) => ({ ...s, note: e.target.value }))}
                    size="small"
                  />
                  <Button
                    variant="contained"
                    disabled={!reportReview.reportId || resolveReport.isPending}
                    onClick={() => resolveReport.mutate(reportReview)}
                  >
                    ثبت نتیجه
                  </Button>
                </Stack>
              </Paper>
            </>
          ) : null}

          {tab === 6 ? (
            <QueryState query={financial}>
              <DataTable
                rows={financial.data?.items}
                columns={[
                  ["earning_id", "شناسه"],
                  ["case_id", "پرونده"],
                  ["status", "وضعیت"],
                  ["amount_minor", "مبلغ (ریال)"],
                  ["appeal_deadline_at", "مهلت اعتراض"],
                  ["settlement_date", "تاریخ تسویه"],
                  ["payment_status", "وضعیت پرداخت"],
                  ["hold_reason", "دلیل مسدودی"],
                ]}
              />
            </QueryState>
          ) : null}

          {tab === 7 ? (
            <>
              <QueryState query={settlements}>
                <DataTable
                  rows={settlements.data?.items}
                  columns={[
                    ["run_id", "شناسه"],
                    ["provider_user_id", "متخصص"],
                    ["period_start", "از"],
                    ["period_end", "تا"],
                    ["gross_minor", "ناخالص"],
                    ["reserved_minor", "رزرو"],
                    ["settleable_minor", "قابل تسویه"],
                    ["status", "وضعیت"],
                    ["scheduled_for", "زمانبندی"],
                  ]}
                />
              </QueryState>
              <Paper variant="outlined" sx={{ p: 2, mt: 2 }}>
                <Typography variant="subtitle1" gutterBottom>تأیید پرداخت تسویه</Typography>
                <Stack direction={{ xs: "column", md: "row" }} gap={2} flexWrap="wrap">
                  <TextField
                    label="شناسه دوره"
                    value={settlementForm.runId}
                    onChange={(e) => setSettlementForm((s) => ({ ...s, runId: e.target.value }))}
                    size="small"
                  />
                  <TextField
                    label="مرجع پرداخت واقعی"
                    value={settlementForm.paymentReference}
                    onChange={(e) => setSettlementForm((s) => ({ ...s, paymentReference: e.target.value }))}
                    size="small"
                  />
                  <Button
                    variant="contained"
                    disabled={!settlementForm.runId || !settlementForm.paymentReference || confirmSettlement.isPending}
                    onClick={() => confirmSettlement.mutate(settlementForm)}
                  >
                    ثبت تأیید پرداخت
                  </Button>
                </Stack>
              </Paper>
            </>
          ) : null}
        </>
      )}
    </Box>
  );
}
