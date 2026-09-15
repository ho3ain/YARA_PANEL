import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import DOMPurify from "dompurify";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Collapse from "@mui/material/Collapse";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import Checkbox from "@mui/material/Checkbox";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tabs from "@mui/material/Tabs";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import {
  useAdminArticle,
  useAdminArticleAudit,
  useAdminArticleQualityGate,
  useAdminTags,
  useAdminTopics,
  useChangeAdminArticleStatus,
  useCreateAdminArticle,
  useScheduleAdminArticle,
  useUpdateAdminArticle,
} from "../../../api/hooks";

/**
 * The server's transition map (content-article.service.ts — TRANSITIONS).
 * Used ONLY to show which actions are possible; every attempt is still
 * decided and enforced by the backend (409 on an invalid move is surfaced).
 */
const SERVER_TRANSITIONS = {
  DRAFT: ["READY_FOR_REVIEW", "ARCHIVED"],
  READY_FOR_REVIEW: ["DRAFT", "APPROVED", "ARCHIVED"],
  APPROVED: ["SCHEDULED", "PUBLISHED", "READY_FOR_REVIEW", "ARCHIVED"],
  SCHEDULED: ["PUBLISHED", "APPROVED", "DRAFT", "ARCHIVED"],
  PUBLISHED: ["ARCHIVED", "DRAFT"],
  ARCHIVED: ["DRAFT"],
};

/** Transitions where the backend's DTO requires an explicit safety review. */
const SAFETY_REVIEW_REQUIRED = new Set(["PUBLISHED", "SCHEDULED"]);

const STATUS_LABELS = {
  DRAFT: "پیش‌نویس",
  READY_FOR_REVIEW: "در انتظار بازبینی",
  APPROVED: "تأییدشده",
  SCHEDULED: "زمان‌بندی‌شده",
  PUBLISHED: "منتشرشده",
  ARCHIVED: "بایگانی",
};

const ACTION_LABELS = {
  create: "ایجاد",
  update: "ویرایش",
  schedule: "زمان‌بندی انتشار",
};

const EDIT_LOCKED = new Set(["PUBLISHED", "SCHEDULED"]);

/**
 * OPS-090 — admin article workspace: editor (exactly CreateArticleDto /
 * UpdateArticleDto), sanitized preview, server-enforced lifecycle actions and
 * a read-only audit tab. React Query owns every request; lifecycle changes
 * are never optimistic (mutate → authoritative refetch → render).
 */
export default function AdminArticleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id;

  const [tab, setTab] = useState(0);
  const [snack, setSnack] = useState(null);
  const [transitionTarget, setTransitionTarget] = useState(null);
  const [note, setNote] = useState("");
  const [safetyReview, setSafetyReview] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");
  const [auditOpen, setAuditOpen] = useState(false);

  // ---- editor form state (field-exact with the DTOs) -----------------------
  const [form, setForm] = useState({
    title: "",
    summary: "",
    body_markdown: "",
    cover_url: "",
    language: "fa",
    status: "DRAFT",
    topic_ids: [],
    tag_ids: [],
    author_user_id: "",
  });
  const [formLoaded, setFormLoaded] = useState(false);

  const article = useAdminArticle(id);
  const topics = useAdminTopics();
  const tags = useAdminTags();
  const audit = useAdminArticleAudit(id);

  const createMutation = useCreateAdminArticle();
  const updateMutation = useUpdateAdminArticle(id);
  const statusMutation = useChangeAdminArticleStatus(id);
  const scheduleMutation = useScheduleAdminArticle(id);
  const qualityGate = useAdminArticleQualityGate(id);
  const [gateResult, setGateResult] = useState(null);

  const data = isNew ? null : article.data;
  const assembled = data?.article ?? data ?? null;
  const status = assembled?.status ?? "DRAFT";
  const topicOptions = Array.isArray(topics.data) ? topics.data : [];
  const tagOptions = Array.isArray(tags.data) ? tags.data : [];
  const editLocked = !isNew && EDIT_LOCKED.has(status);

  // Load the assembled server article into the form exactly once.
  if (!isNew && article.isSuccess && !formLoaded) {
    setFormLoaded(true);
    setForm({
      title: assembled?.title ?? "",
      summary: assembled?.summary ?? "",
      body_markdown: assembled?.body_markdown ?? "",
      cover_url: assembled?.cover_url ?? "",
      language: assembled?.language ?? "fa",
      status: assembled?.status ?? "DRAFT",
      topic_ids: (assembled?.topics ?? []).map((t) => t.id),
      tag_ids: (assembled?.tags ?? []).map((t) => t.id),
      author_user_id: assembled?.author_user_id ?? "",
    });
  }

  const setField = (key) => (event) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const mutation = isNew ? createMutation : updateMutation;

  const save = async () => {
    setGateResult(null);
    const dto = {
      title: form.title,
      summary: form.summary,
      body_markdown: form.body_markdown,
      cover_url: form.cover_url || undefined,
      language: form.language || "fa",
      topic_ids: form.topic_ids,
      tag_ids: form.tag_ids,
    };
    if (isNew) {
      if (!form.author_user_id) {
        setSnack({
          severity: "warning",
          text: "شناسهٔ نویسنده (UUID) الزامی است — CreateArticleDto.",
        });
        return;
      }
      dto.author_user_id = form.author_user_id;
    }
    try {
      const saved = await mutation.mutateAsync(dto);
      setSnack({ severity: "success", text: "ذخیره شد." });
      if (isNew && saved?.id) {
        navigate(`/admin/content/articles/${saved.id}`, { replace: true });
      }
    } catch (error) {
      setSnack({
        severity: "error",
        text:
          error?.response?.data?.message ||
          error?.message ||
          "ذخیره ناموفق بود.",
      });
    }
  };

  const askTransition = (target) => {
    setNote("");
    setSafetyReview(false);
    setTransitionTarget(target);
  };

  const confirmTransition = async () => {
    try {
      await statusMutation.mutateAsync({
        to: transitionTarget,
        ...(note ? { note } : {}),
        ...(SAFETY_REVIEW_REQUIRED.has(transitionTarget)
          ? { safety_review: safetyReview }
          : {}),
      });
      setSnack({ severity: "success", text: "وضعیت به‌روزرسانی شد." });
      setTransitionTarget(null);
    } catch (error) {
      setSnack({
        severity: "error",
        text:
          error?.response?.data?.message ||
          "تغییر وضعیت پذیرفته نشد (سرور تصمیم‌گیرنده است).",
      });
    }
  };

  const confirmSchedule = async () => {
    try {
      await scheduleMutation.mutateAsync({ scheduled_at: scheduledAt });
      setSnack({ severity: "success", text: "زمان‌بندی ثبت شد." });
      setScheduleOpen(false);
    } catch (error) {
      setSnack({
        severity: "error",
        text:
          error?.response?.data?.message ||
          "زمان‌بندی پذیرفته نشد (زمان باید در آینده باشد).",
      });
    }
  };

  const runGate = async () => {
    setGateResult(null);
    try {
      const result = await qualityGate.mutateAsync();
      setGateResult({ ok: true, result });
    } catch (error) {
      setGateResult({
        ok: false,
        message:
          error?.response?.data?.message || "گیت انتشار هنوز پاس نشده است.",
      });
    }
  };

  // Preview renders the backend-shaped body through DOMPurify — the only
  // sink for article HTML in the panel (roadmap §8.6).
  const previewHtml = useMemo(
    () => DOMPurify.sanitize(form.body_markdown || ""),
    [form.body_markdown],
  );

  const auditRows = Array.isArray(audit.data)
    ? audit.data
    : Array.isArray(audit.data?.items)
      ? audit.data.items
      : [];

  if (!isNew && article.isPending) {
    return (
      <Box sx={{ display: "grid", placeItems: "center", py: 10 }}>
        <CircularProgress aria-label="در حال دریافت مقاله" />
      </Box>
    );
  }

  if (!isNew && article.isError) {
    const code =
      article.error?.status ?? article.error?.response?.status ?? null;
    return (
      <Box sx={{ p: { xs: 2, md: 3 } }}>
        <Alert severity={code === 403 ? "warning" : "error"}>
          {code === 403
            ? "دسترسی به مدیریت محتوا ندارید."
            : code === 404
              ? "مقاله یافت نشد."
              : "خطا در دریافت مقاله."}
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ mb: 2, flexWrap: "wrap", gap: 1 }}
      >
        <Stack direction="row" spacing={1} alignItems="center">
          <Typography variant="h5" fontWeight={700}>
            {isNew ? "مقالهٔ جدید" : form.title || "مقاله"}
          </Typography>
          {!isNew ? (
            <Chip size="small" label={STATUS_LABELS[status] ?? status} />
          ) : null}
        </Stack>
        <Button onClick={() => navigate("/admin/content")}>بازگشت</Button>
      </Stack>

      {editLocked ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          مقاله در وضعیت «{STATUS_LABELS[status]}» است؛ محتوای آن برای ویرایش
          قفل است (قاعدهٔ سمت سرور). برای ویرایش ابتدا وضعیت را تغییر دهید.
        </Alert>
      ) : null}

      <Paper sx={{ mb: 2 }}>
        <Tabs value={tab} onChange={(_, next) => setTab(next)}>
          <Tab label="ویرایش" />
          <Tab label="پیش‌نمایش" />
          <Tab label="چرخهٔ انتشار" />
          <Tab label="حسابرسی" />
        </Tabs>
      </Paper>

      {tab === 0 ? (
        <Paper sx={{ p: 2 }}>
          <Stack spacing={2}>
            <TextField
              label="عنوان"
              value={form.title}
              onChange={setField("title")}
              disabled={editLocked}
              inputProps={{ maxLength: 300 }}
            />
            <TextField
              label="خلاصه"
              value={form.summary}
              onChange={setField("summary")}
              disabled={editLocked}
              multiline
              minRows={2}
              inputProps={{ maxLength: 500 }}
            />
            <TextField
              label="بدنه (Markdown)"
              value={form.body_markdown}
              onChange={setField("body_markdown")}
              disabled={editLocked}
              multiline
              minRows={10}
            />
            <TextField
              label="نشانی تصویر کاور (اختیاری)"
              value={form.cover_url}
              onChange={setField("cover_url")}
              disabled={editLocked}
            />
            <TextField
              select
              label="زبان"
              value={form.language}
              onChange={setField("language")}
              disabled={editLocked}
            >
              <MenuItem value="fa">فارسی</MenuItem>
              <MenuItem value="en">انگلیسی</MenuItem>
            </TextField>
            <TextField
              select
              label="موضوع‌ها"
              value={form.topic_ids}
              onChange={setField("topic_ids")}
              disabled={editLocked}
              SelectProps={{ multiple: true }}
              helperText="موضوع‌های مرتبط با مقاله"
            >
              {topicOptions.map((topic) => (
                <MenuItem key={topic.id} value={topic.id}>
                  {topic.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="برچسب‌ها"
              value={form.tag_ids}
              onChange={setField("tag_ids")}
              disabled={editLocked}
              SelectProps={{ multiple: true }}
              helperText="برچسب‌های آزاد"
            >
              {tagOptions.map((tag) => (
                <MenuItem key={tag.id} value={tag.id}>
                  {tag.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label={isNew ? "شناسهٔ نویسنده (UUID — الزامی)" : "شناسهٔ نویسنده"}
              value={form.author_user_id}
              onChange={setField("author_user_id")}
              disabled={editLocked || !isNew}
              helperText={
                isNew
                  ? "طبق CreateArticleDto الزامی است."
                  : "نویسنده از سرویس مقاله دریافت می‌شود."
              }
            />
            <Divider />
            <Stack direction="row" spacing={1}>
              <Button
                variant="contained"
                onClick={save}
                disabled={
                  editLocked || mutation.isPending || !form.title || !form.summary
                }
              >
                {mutation.isPending ? <CircularProgress size={20} /> : "ذخیره"}
              </Button>
              <Button
                onClick={() => setTab(1)}
                disabled={editLocked}
              >
                پیش‌نمایش
              </Button>
            </Stack>
          </Stack>
        </Paper>
      ) : null}

      {tab === 1 ? (
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6">{form.title || "بدون عنوان"}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {form.summary}
          </Typography>
          <Divider sx={{ my: 2 }} />
          {previewHtml ? (
            <Box
              data-testid="article-preview"
              sx={{ "& img": { maxWidth: "100%" } }}
              dangerouslySetInnerHTML={{ __html: previewHtml }}
            />
          ) : (
            <Alert severity="info">بدنه‌ای برای پیش‌نمایش وجود ندارد.</Alert>
          )}
          <Alert severity="info" sx={{ mt: 2 }}>
            پیش‌نمایش با پاک‌سازی DOMPurify رندر می‌شود؛ ارزیابی مخاطبِ واقعی از
            مسیر «پیش‌نمایش به‌عنوان کاربر» سرویس هدف‌گیری انجام می‌شود (خارج از
            این صفحه).
          </Alert>
        </Paper>
      ) : null}

      {tab === 2 ? (
        <Paper sx={{ p: 2 }}>
          <Typography variant="subtitle1" fontWeight={700} gutterBottom>
            اقدامات وضعیت (تصمیم نهایی با سرور است)
          </Typography>
          <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", gap: 1 }}>
            {(SERVER_TRANSITIONS[status] ?? []).map((target) => (
              <Button
                key={target}
                variant={target === "PUBLISHED" ? "contained" : "outlined"}
                color={target === "ARCHIVED" ? "warning" : "primary"}
                onClick={() =>
                  target === "SCHEDULED" ? setScheduleOpen(true) : askTransition(target)
                }
                disabled={statusMutation.isPending}
              >
                {target === "SCHEDULED" ? "زمان‌بندی انتشار" : STATUS_LABELS[target]}
              </Button>
            ))}
          </Stack>
          <Divider sx={{ my: 2 }} />
          <Stack direction="row" spacing={1} alignItems="center">
            <Button onClick={runGate} disabled={qualityGate.isPending}>
              {qualityGate.isPending ? <CircularProgress size={20} /> : "اجرای گیت انتشار (بدون تغییر وضعیت)"}
            </Button>
          </Stack>
          {gateResult ? (
            <Alert
              severity={gateResult.ok ? "success" : "warning"}
              sx={{ mt: 2 }}
            >
              {gateResult.ok
                ? "گیت انتشار پاس شد."
                : gateResult.message || "گیت انتشار پاس نشد."}
            </Alert>
          ) : null}
        </Paper>
      ) : null}

      {tab === 3 ? (
        <Paper sx={{ p: 2 }}>
          {!isNew ? (
            <>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                <Button
                  onClick={() => setAuditOpen((open) => !open)}
                  aria-expanded={auditOpen}
                >
                  {auditOpen ? "بستن تاریخچه" : "نمایش تاریخچه"}
                </Button>
                {audit.isPending ? <CircularProgress size={18} /> : null}
              </Stack>
              <Collapse in={auditOpen}>
                {audit.isError ? (
                  <Alert severity="error">خطا در دریافت تاریخچه.</Alert>
                ) : auditRows.length === 0 ? (
                  <Alert severity="info">رکورد حسابرسی ثبت نشده است.</Alert>
                ) : (
                  <TableContainer>
                    <Table size="small" aria-label="تاریخچهٔ حسابرسی مقاله">
                      <TableHead>
                        <TableRow>
                          <TableCell>رویداد</TableCell>
                          <TableCell>عامل</TableCell>
                          <TableCell>زمان</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {auditRows.map((row) => (
                          <TableRow key={row.id}>
                            <TableCell>
                              {ACTION_LABELS[row.action] ?? row.action}
                            </TableCell>
                            <TableCell
                              sx={{
                                maxWidth: 220,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {row.performed_by ?? "—"}
                            </TableCell>
                            <TableCell>
                              {row.created_at
                                ? new Date(row.created_at).toLocaleString("fa-IR")
                                : "—"}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </Collapse>
            </>
          ) : (
            <Alert severity="info">
              پس از ذخیرهٔ مقاله، تاریخچهٔ حسابرسی در همین برگه نمایش داده می‌شود.
            </Alert>
          )}
        </Paper>
      ) : null}

      <Dialog open={Boolean(transitionTarget)} onClose={() => setTransitionTarget(null)}>
        <DialogTitle>
          تغییر وضعیت به «{STATUS_LABELS[transitionTarget] ?? transitionTarget}»
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {SAFETY_REVIEW_REQUIRED.has(transitionTarget) ? (
              <FormControlLabel
                control={
                  <Checkbox
                    checked={safetyReview}
                    onChange={(e) => setSafetyReview(e.target.checked)}
                  />
                }
                label="بازبینی ایمنی محتوا انجام شده است (الزام DTO)"
              />
            ) : null}
            <TextField
              label="یادداشت (اختیاری)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              multiline
              minRows={2}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTransitionTarget(null)}>انصراف</Button>
          <Button
            variant="contained"
            onClick={confirmTransition}
            disabled={
              statusMutation.isPending ||
              (SAFETY_REVIEW_REQUIRED.has(transitionTarget) && !safetyReview)
            }
          >
            تایید
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={scheduleOpen} onClose={() => setScheduleOpen(false)}>
        <DialogTitle>زمان‌بندی انتشار</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            type="datetime-local"
            label="زمان انتشار (آینده)"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            sx={{ mt: 2 }}
            helperText="زمان باید در آینده باشد (ScheduleArticleDto)."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setScheduleOpen(false)}>انصراف</Button>
          <Button
            variant="contained"
            onClick={confirmSchedule}
            disabled={!scheduledAt || scheduleMutation.isPending}
          >
            ثبت
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={Boolean(snack)}
        autoHideDuration={4000}
        onClose={() => setSnack(null)}
        message={snack?.text}
      />
    </Box>
  );
}
