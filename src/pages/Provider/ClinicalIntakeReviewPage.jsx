import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  FormControlLabel,
  LinearProgress,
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

import { usePermission } from "../../auth/access";
import {
  decideClinicalIntakeReview,
  listApprovedBankQuestions,
  listClinicalReviewQueue,
  proposeClinicalQuestion,
  startClinicalIntakeReview,
} from "../../api/intakeGovernanceApi";

function errorText(err) {
  const code = err?.response?.data?.message || err?.message || "";
  if (err?.status === 403 || err?.response?.status === 403) {
    return `عدم دسترسی یا محدودیت تفکیک وظایف (۴۰۳): ${code}`;
  }
  return String(code || "خطا در ارتباط با سرور");
}

export default function ClinicalIntakeReviewPage() {
  const canReview = usePermission("intake.clinical.review");
  const canApprove = usePermission("intake.clinical.approve");
  const queryClient = useQueryClient();
  const [tab, setTab] = useState(0);
  const [notesByKey, setNotesByKey] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [proposal, setProposal] = useState({
    question_key: "",
    label_fa: "",
    label_en: "",
    question_type: "BOOLEAN",
    clinical_category: "clinical_safety",
    submit_for_review: true,
  });

  const queueQuery = useQuery({
    queryKey: ["clinical-review-queue"],
    queryFn: listClinicalReviewQueue,
    enabled: canReview,
    retry: false,
  });

  const bankQuery = useQuery({
    queryKey: ["clinical-approved-questions"],
    queryFn: listApprovedBankQuestions,
    enabled: canReview,
    retry: false,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["clinical-review-queue"] });
    queryClient.invalidateQueries({ queryKey: ["clinical-approved-questions"] });
  };

  const startMutation = useMutation({
    mutationFn: ({ entityType, id }) => startClinicalIntakeReview(entityType, id),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "بازبینی بالینی آغاز شد." });
      refresh();
    },
    onError: (err) => setFeedback({ severity: "error", message: errorText(err) }),
  });

  const decideMutation = useMutation({
    mutationFn: ({ entityType, id, decision, notes }) =>
      decideClinicalIntakeReview(entityType, id, { decision, notes }),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "رأی بازبینی بالینی در سرور ثبت شد." });
      refresh();
    },
    onError: (err) => setFeedback({ severity: "error", message: errorText(err) }),
  });

  const proposeMutation = useMutation({
    mutationFn: (payload) =>
      proposeClinicalQuestion({
        ...payload,
        label_en: (payload.label_en || "").trim() || payload.label_fa.trim(),
      }),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "پیشنهاد سوال بالینی ثبت شد (انتشار فقط پس از بررسی متخصص دیگر و ادمین)." });
      setProposal({
        question_key: "",
        label_fa: "",
        label_en: "",
        question_type: "BOOLEAN",
        clinical_category: "clinical_safety",
        submit_for_review: true,
      });
      refresh();
    },
    onError: (err) => setFeedback({ severity: "error", message: errorText(err) }),
  });

  if (!canReview) {
    return <Alert severity="error">مجوز بازبینی بالینی شرح‌حال برای حساب شما فعال نیست.</Alert>;
  }

  const queueRows = [
    ...(queueQuery.data?.questions ?? []).map((x) => ({ ...x, entityType: "QUESTION", id: x.question_id, title: x.label_fa })),
    ...(queueQuery.data?.questionnaires ?? []).map((x) => ({ ...x, entityType: "QUESTIONNAIRE", id: x.questionnaire_id, title: x.title_fa })),
    ...(queueQuery.data?.rules ?? []).map((x) => ({ ...x, entityType: "RULE", id: x.rule_id, title: x.name_fa })),
    ...(queueQuery.data?.topics ?? []).map((x) => ({ ...x, entityType: "TOPIC", id: x.topic_id, title: x.name_fa })),
  ];

  return (
    <Box dir="rtl" sx={{ p: { xs: 1, md: 3 } }}>
      <Typography component="h1" variant="h5" gutterBottom>
        میز بازبینی و تایید بالینی (پزشک / داروساز)
      </Typography>
      <Alert severity="info" sx={{ mb: 2 }}>
        متخصص احراز هویت‌شده می‌تواند محتوای بالینی ارسال‌شده را بازبینی و تایید یا رد کند و سوال جدید پیشنهاد دهد؛ تایید سوال پیشنهادی خود یا انتشار مستقیم طبق تفکیک وظایف مجاز نیست.
      </Alert>

      {feedback && (
        <Alert severity={feedback.severity} sx={{ mb: 2 }} onClose={() => setFeedback(null)}>
          {feedback.message}
        </Alert>
      )}
      {(queueQuery.isFetching || startMutation.isPending || decideMutation.isPending) && <LinearProgress sx={{ mb: 2 }} />}

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label={`صف بازبینی (${queueRows.length})`} />
        <Tab label={`بانک سوالات تاییدشده (${bankQuery.data?.length ?? 0})`} />
        <Tab label="پیشنهاد سوال بالینی جدید" />
      </Tabs>

      {tab === 0 && (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>نوع</TableCell>
                <TableCell>عنوان</TableCell>
                <TableCell>نسخه</TableCell>
                <TableCell>وضعیت</TableCell>
                <TableCell>یادداشت بالینی</TableCell>
                <TableCell>اقدامات</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {queueRows.map((row) => {
                const key = `${row.entityType}:${row.id}`;
                return (
                  <TableRow key={key}>
                    <TableCell>{row.entityType}</TableCell>
                    <TableCell>{row.title}</TableCell>
                    <TableCell>v{row.version}</TableCell>
                    <TableCell>
                      <Chip size="small" label={row.governance_status} />
                    </TableCell>
                    <TableCell>
                      <TextField
                        size="small"
                        placeholder="توضیح مستند بالینی..."
                        value={notesByKey[key] ?? ""}
                        onChange={(e) => setNotesByKey((m) => ({ ...m, [key]: e.target.value }))}
                      />
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.5} flexWrap="wrap">
                        {row.governance_status === "SUBMITTED_FOR_REVIEW" && (
                          <Button
                            size="small"
                            onClick={() => startMutation.mutate({ entityType: row.entityType, id: row.id })}
                          >
                            شروع بررسی
                          </Button>
                        )}
                        {canApprove && (
                          <>
                            <Button
                              size="small"
                              variant="contained"
                              color="success"
                              onClick={() =>
                                decideMutation.mutate({
                                  entityType: row.entityType,
                                  id: row.id,
                                  decision: "APPROVE",
                                  notes: notesByKey[key] || "Clinically verified",
                                })
                              }
                            >
                              تأیید
                            </Button>
                            <Button
                              size="small"
                              color="warning"
                              onClick={() =>
                                decideMutation.mutate({
                                  entityType: row.entityType,
                                  id: row.id,
                                  decision: "CHANGES_REQUESTED",
                                  notes: notesByKey[key] || "Needs clinical revision",
                                })
                              }
                            >
                              درخواست اصلاح
                            </Button>
                            <Button
                              size="small"
                              color="error"
                              onClick={() =>
                                decideMutation.mutate({
                                  entityType: row.entityType,
                                  id: row.id,
                                  decision: "REJECT",
                                  notes: notesByKey[key] || "Clinically unsafe",
                                })
                              }
                            >
                              رد
                            </Button>
                          </>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {tab === 1 && (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>کلید</TableCell>
                <TableCell>سوال</TableCell>
                <TableCell>نوع</TableCell>
                <TableCell>حوزه</TableCell>
                <TableCell>وضعیت</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(bankQuery.data ?? []).map((q) => (
                <TableRow key={q.question_id}>
                  <TableCell>{q.question_key}</TableCell>
                  <TableCell>{q.label_fa}</TableCell>
                  <TableCell>{q.question_type}</TableCell>
                  <TableCell>{q.clinical_category || q.clinical_domain || "—"}</TableCell>
                  <TableCell>{q.governance_status}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {tab === 2 && (
        <Paper
          component="form"
          variant="outlined"
          sx={{ p: 2, maxWidth: 640 }}
          onSubmit={(e) => {
            e.preventDefault();
            proposeMutation.mutate(proposal);
          }}
        >
          <Stack spacing={2}>
            <Typography variant="h6">پیشنهاد سوال جدید برای بانک سوالات</Typography>
            <TextField
              label="کلید سوال"
              required
              size="small"
              value={proposal.question_key}
              onChange={(e) => setProposal((p) => ({ ...p, question_key: e.target.value }))}
            />
            <TextField
              label="متن فارسی سوال"
              required
              size="small"
              value={proposal.label_fa}
              onChange={(e) => setProposal((p) => ({ ...p, label_fa: e.target.value }))}
            />
            <TextField
              label="متن انگلیسی"
              size="small"
              value={proposal.label_en}
              onChange={(e) => setProposal((p) => ({ ...p, label_en: e.target.value }))}
            />
            <TextField
              label="نوع پاسخ"
              select
              size="small"
              value={proposal.question_type}
              onChange={(e) => setProposal((p) => ({ ...p, question_type: e.target.value }))}
            >
              <MenuItem value="BOOLEAN">BOOLEAN</MenuItem>
              <MenuItem value="SINGLE_SELECT">SINGLE_SELECT</MenuItem>
              <MenuItem value="SHORT_TEXT">SHORT_TEXT</MenuItem>
              <MenuItem value="NUMBER">NUMBER</MenuItem>
            </TextField>
            <FormControlLabel
              control={
                <Checkbox
                  checked={proposal.submit_for_review}
                  onChange={(e) => setProposal((p) => ({ ...p, submit_for_review: e.target.checked }))}
                />
              }
              label="ارسال فوری به صف بازبینی متخصصان"
            />
            <Button type="submit" variant="contained" disabled={proposeMutation.isPending}>
              ثبت پیشنهاد بالینی
            </Button>
          </Stack>
        </Paper>
      )}
    </Box>
  );
}
