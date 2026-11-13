import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  FormControlLabel,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  createCaseDataAccessRequest,
  downloadCaseSharedAttachment,
  getCaseDataSharingState,
  getCaseIntakeSummary,
  readCaseSharedClinicalData,
} from "../../api/dataSharingApi";

const DATA_SCOPES = [
  { key: "MEDICATIONS", label: "فهرست داروهای بیمار" },
  { key: "MEDICATION_ADHERENCE", label: "گزارش پایبندی دارویی (۳ منبع مجزا)" },
  { key: "PRESCRIPTIONS", label: "نسخه‌های پیشین" },
  { key: "LAB_RESULTS", label: "نتایج آزمایش‌ها" },
  { key: "HEALTH_OBSERVATIONS", label: "مشاهدات و تاریخچه سلامت" },
  { key: "CLINICAL_HISTORY", label: "سوابق بالینی" },
  { key: "ATTACHMENTS", label: "پیوست‌ها و مدارک" },
];

const PURPOSE_OPTIONS = [
  { code: "MEDICATION_SAFETY_REVIEW", label: "بررسی ایمنی و تداخل دارویی" },
  { code: "CONSULTATION_ASSESSMENT", label: "ارزیابی بالینی پرونده مشاوره" },
  { code: "ADHERENCE_FOLLOWUP", label: "پیگیری پایبندی دارویی بیمار" },
  { code: "CLINICAL_CONTEXT", label: "دریافت پیش‌زمینه بالینی مرتبط" },
];

export default function CaseClinicalSharingPanel({ caseId }) {
  const queryClient = useQueryClient();
  const [selectedScopes, setSelectedScopes] = useState(["MEDICATION_ADHERENCE"]);
  const [purposeCode, setPurposeCode] = useState("MEDICATION_SAFETY_REVIEW");
  const [purposeFa, setPurposeFa] = useState("بررسی تداخل و پایبندی دارویی برای تصمیم بالینی مشاوره");
  const [durationHours, setDurationHours] = useState(24);
  const [dataFrom, setDataFrom] = useState("");
  const [dataTo, setDataTo] = useState("");
  const [activeDataType, setActiveDataType] = useState("MEDICATION_ADHERENCE");
  const [feedback, setFeedback] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  const summaryQuery = useQuery({
    queryKey: ["case-intake-summary", caseId],
    queryFn: () => getCaseIntakeSummary(caseId),
    enabled: Boolean(caseId),
    retry: false,
  });

  const sharingStateQuery = useQuery({
    queryKey: ["case-data-sharing", caseId],
    queryFn: () => getCaseDataSharingState(caseId),
    enabled: Boolean(caseId),
    retry: false,
  });

  const sharedDataQuery = useQuery({
    queryKey: ["case-shared-data", caseId, activeDataType],
    queryFn: () => readCaseSharedClinicalData(caseId, activeDataType),
    enabled: false,
    retry: false,
  });

  const requestMutation = useMutation({
    mutationFn: () =>
      createCaseDataAccessRequest(caseId, {
        requested_data_types: selectedScopes,
        purpose_code: purposeCode,
        purpose_description: purposeFa.trim(),
        requested_duration_hours: Number(durationHours) || 24,
        ...(dataFrom ? { time_range_from: new Date(dataFrom).toISOString() } : {}),
        ...(dataTo ? { time_range_to: new Date(dataTo).toISOString() } : {}),
      }),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "درخواست دسترسی با دامنه مشخص برای بیمار ارسال شد." });
      queryClient.invalidateQueries({ queryKey: ["case-data-sharing", caseId] });
    },
    onError: (err) => {
      setFeedback({
        severity: "error",
        message: err?.response?.data?.message || err?.message || "ارسال درخواست دسترسی ممکن نشد.",
      });
    },
  });

  if (!caseId) {
    return (
      <Paper variant="outlined" sx={{ p: 2, mt: 2 }}>
        <Typography variant="body2" color="text.secondary">
          برای مشاهده خلاصه بالینی شرح‌حال و درخواست دسترسی به سوابق/پایبندی دارویی، شناسه پرونده را وارد کنید.
        </Typography>
      </Paper>
    );
  }

  const adherenceData =
    sharedDataQuery.data?.data_type === "MEDICATION_ADHERENCE"
      ? (sharedDataQuery.data.data ?? sharedDataQuery.data)
      : null;

  const sharedAttachments = Array.isArray(sharedDataQuery.data?.attachments)
    ? sharedDataQuery.data.attachments
    : null;

  async function handleDownloadAttachment(att) {
    setDownloadingId(att.attachment_id);
    setFeedback(null);
    try {
      const result = await downloadCaseSharedAttachment(caseId, att.attachment_id);
      const blob =
        result.blob instanceof Blob
          ? result.blob
          : new Blob([result.blob], { type: result.mimeType || "application/octet-stream" });
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `case-${caseId}-attachment-${att.attachment_id}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setFeedback({ severity: "success", message: "فایل امن با مجوز و بررسی سلامت دانلود شد." });
    } catch (err) {
      const raw = err?.response?.data?.message || err?.message || "";
      const friendly = String(raw).includes("ATTACHMENT_NOT_CLEAN")
        ? "این فایل هنوز اسکن امنیتی موفق (clean) ندارد و دریافت آن قفل است."
        : String(raw).includes("DATA_SHARING_GRANT")
          ? "مجوز اشتراک‌گذاری فایل برای این پرونده فعال نیست یا منقضی شده است."
          : raw || "دریافت امن فایل ممکن نشد.";
      setFeedback({ severity: "error", message: friendly });
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <Paper variant="outlined" sx={{ p: 2, mt: 2 }} dir="rtl">
      <Typography variant="h6" gutterBottom>
        پرونده بالینی و اشتراک‌گذاری داده با رضایت بیمار (فاز ۲)
      </Typography>

      {feedback && (
        <Alert severity={feedback.severity} sx={{ mb: 2 }} onClose={() => setFeedback(null)}>
          {feedback.message}
        </Alert>
      )}

      {summaryQuery.data && (
        <Box sx={{ mb: 2, p: 1.5, bgcolor: "action.hover", borderRadius: 1 }}>
          <Typography variant="subtitle2">خلاصه شرح‌حال پرونده (بدون هویت مستقیم)</Typography>
          <Typography variant="body2">
            شماره پرونده: {summaryQuery.data.case_number || summaryQuery.data.case_id} | وضعیت: {summaryQuery.data.status || "—"} | برای شخص دیگر:{" "}
            {summaryQuery.data.requester_type === "representative" || summaryQuery.data.is_for_someone_else ? "بله (پرونده بیمار واقعی)" : "خیر"}
          </Typography>
          {Array.isArray(summaryQuery.data.answers) && summaryQuery.data.answers.length > 0 && (
            <Stack direction="row" spacing={0.5} flexWrap="wrap" gap={0.5} sx={{ mt: 1 }}>
              {summaryQuery.data.answers.map((ans) => (
                <Chip
                  key={ans.question_id || ans.question_key}
                  size="small"
                  color={
                    ans.answer_status === "INVALIDATED"
                      ? "warning"
                      : ans.answer_status === "RECONFIRMED_AFTER_INVALIDATION"
                        ? "info"
                        : "default"
                  }
                  label={
                    ans.answer_status === "INVALIDATED"
                      ? `${ans.question_key}: نامعتبرشده (${ans.invalidation_reason || ans.invalidated_reason || "تغییر پاسخ قبلی"})`
                      : `${ans.question_key}: ${ans.answer_status}`
                  }
                />
              ))}
            </Stack>
          )}
        </Box>
      )}
      {summaryQuery.isError && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          خلاصه شرح‌حال این پرونده در دسترس نیست (کد خطا: {summaryQuery.error?.response?.status || summaryQuery.error?.status || "نامشخص"}).
        </Alert>
      )}

      <Stack spacing={1.5} sx={{ mb: 2 }}>
        <Typography variant="subtitle2">ارسال درخواست دسترسی محدود به داده‌های بیمار:</Typography>
        <Stack direction="row" flexWrap="wrap">
          {DATA_SCOPES.map((sc) => (
            <FormControlLabel
              key={sc.key}
              control={
                <Checkbox
                  checked={selectedScopes.includes(sc.key)}
                  onChange={(e) =>
                    setSelectedScopes((prev) =>
                      e.target.checked ? [...prev, sc.key] : prev.filter((x) => x !== sc.key),
                    )
                  }
                />
              }
              label={sc.label}
            />
          ))}
        </Stack>
        <Stack direction={{ xs: "column", md: "row" }} spacing={1}>
          <TextField
            select
            label="کد هدف بالینی"
            size="small"
            SelectProps={{ native: true }}
            sx={{ minWidth: 220 }}
            value={purposeCode}
            onChange={(e) => setPurposeCode(e.target.value)}
          >
            {PURPOSE_OPTIONS.map((p) => (
              <option key={p.code} value={p.code}>{p.label}</option>
            ))}
          </TextField>
          <TextField
            label="دلیل بالینی درخواست (فارسی)"
            size="small"
            fullWidth
            value={purposeFa}
            onChange={(e) => setPurposeFa(e.target.value)}
          />
          <TextField
            label="از تاریخ داده (اختیاری)"
            type="date"
            size="small"
            InputLabelProps={{ shrink: true }}
            value={dataFrom}
            onChange={(e) => setDataFrom(e.target.value)}
          />
          <TextField
            label="تا تاریخ داده (اختیاری)"
            type="date"
            size="small"
            InputLabelProps={{ shrink: true }}
            value={dataTo}
            onChange={(e) => setDataTo(e.target.value)}
          />
          <TextField
            label="مدت دسترسی (ساعت)"
            type="number"
            size="small"
            sx={{ width: 160 }}
            value={durationHours}
            onChange={(e) => setDurationHours(e.target.value)}
          />
          <Button
            variant="contained"
            disabled={selectedScopes.length === 0 || requestMutation.isPending}
            onClick={() => requestMutation.mutate()}
          >
            ارسال درخواست رضایت
          </Button>
        </Stack>
      </Stack>

      <Typography variant="subtitle2" gutterBottom>
        وضعیت مجوزها ({sharingStateQuery.data?.grants?.length ?? 0} مجوز / {sharingStateQuery.data?.requests?.length ?? 0} درخواست):
      </Typography>
      <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mb: 2 }}>
        {(sharingStateQuery.data?.grants ?? []).map((g) => (
          <Chip
            key={g.grant_id}
            size="small"
            color={g.status === "ACTIVE" ? "success" : "default"}
            label={`${(g.allowed_data_types || g.granted_scopes || []).join(", ")} — ${g.status}`}
          />
        ))}
      </Stack>

      <Stack direction={{ xs: "column", md: "row" }} spacing={1} alignItems="center">
        <TextField
          select
          size="small"
          label="نوع داده برای مطالعه"
          SelectProps={{ native: true }}
          value={activeDataType}
          onChange={(e) => setActiveDataType(e.target.value)}
        >
          {DATA_SCOPES.map((s) => (
            <option key={s.key} value={s.key}>{s.label}</option>
          ))}
        </TextField>
        <Button variant="outlined" onClick={() => sharedDataQuery.refetch()}>
          مطالعه داده مجوزدار
        </Button>
      </Stack>

      {sharedDataQuery.isError && (
        <Alert severity="error" sx={{ mt: 2 }}>
          دسترسی به داده انتخاب‌شده مجاز نیست یا توسط بیمار لغو/منقضی شده است (کد: {sharedDataQuery.error?.response?.status || sharedDataQuery.error?.status || 403}).
        </Alert>
      )}

      {adherenceData && (
        <Stack spacing={1} sx={{ mt: 2 }}>
          <Alert severity="info">
            دسترسی فقط‌خواندنی ({adherenceData.access_mode || "READ_ONLY"}) | تفکیک سه‌گانه اعتبار داده: تجویزی / برنامه‌ریزی‌شده ({adherenceData.prescribed_or_planned?.length ?? 0})، گزارش‌شده توسط بیمار / مراقب ({adherenceData.patient_reported_intake?.length ?? 0})، ثبت‌شده توسط دستگاه ({adherenceData.device_generated_data?.length ?? 0})، شاخص‌های محاسبه‌شده ({Array.isArray(adherenceData.adherence_summary) ? adherenceData.adherence_summary.length : (adherenceData.adherence_summary?.adherence_score ?? "—")})
          </Alert>
          <Box sx={{ p: 1.5, bgcolor: "background.default", borderRadius: 1, overflowX: "auto" }}>
            <pre style={{ margin: 0, fontSize: 12 }}>{JSON.stringify(adherenceData, null, 2)}</pre>
          </Box>
        </Stack>
      )}

      {sharedAttachments && (
        <Stack spacing={1} sx={{ mt: 2 }}>
          <Typography variant="subtitle2">
            پیوست‌های پرونده ({sharedAttachments.length}) — دریافت تنها برای فایل‌های دارای اسکن «clean» و مجوز فعال ممکن است
          </Typography>
          {sharedAttachments.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              هیچ پیوستی برای این پرونده ثبت نشده است.
            </Typography>
          ) : (
            sharedAttachments.map((att) => {
              const clean = att.scan_state === "clean";
              return (
                <Paper key={att.attachment_id} variant="outlined" sx={{ p: 1.25 }}>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1} justifyContent="space-between" alignItems="center">
                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                      <Typography variant="body2" fontWeight={600}>
                        {att.document_type || "فایل بالینی"} ({att.detected_mime_type})
                      </Typography>
                      <Chip
                        size="small"
                        color={clean ? "success" : "warning"}
                        label={`وضعیت اسکن: ${att.scan_state || "quarantined"}`}
                      />
                    </Stack>
                    <Button
                      size="small"
                      variant={clean ? "contained" : "outlined"}
                      disabled={downloadingId === att.attachment_id}
                      onClick={() => handleDownloadAttachment(att)}
                    >
                      {downloadingId === att.attachment_id ? "در حال دریافت..." : "دریافت فایل امن"}
                    </Button>
                  </Stack>
                </Paper>
              );
            })
          )}
        </Stack>
      )}

      {sharedDataQuery.data && !adherenceData && !sharedAttachments && (
        <Box sx={{ mt: 2, p: 1.5, bgcolor: "background.default", borderRadius: 1, overflowX: "auto" }}>
          <pre style={{ margin: 0, fontSize: 12 }}>{JSON.stringify(sharedDataQuery.data, null, 2)}</pre>
        </Box>
      )}
    </Paper>
  );
}
