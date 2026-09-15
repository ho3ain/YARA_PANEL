import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";

import {
  useAddAdminJourneyStep,
  useAdminJourney,
  useAdminJourneys,
  useCreateAdminJourney,
  usePublishAdminJourney,
} from "../../../api/hooks";

/**
 * OPS-092 — health journeys as a PURE consumer of /content/admin/journeys.
 * Publish is server-gated (a journey without steps is refused) and the
 * refusal is shown truthfully; nothing about "the shelf" is decided here —
 * the reader app asks the backend what is published.
 */

const STEP_KINDS = ["ARTICLE", "ACTION", "PRODUCT", "TREATMENT", "REMINDER", "HEALTH_RECORD"];

const KIND_LABELS = {
  ARTICLE: "مقاله",
  ACTION: "اقدام",
  PRODUCT: "محصول",
  TREATMENT: "درمان",
  REMINDER: "یادآور",
  HEALTH_RECORD: "ثبت سلامت",
};

const JOURNEY_STATUS = {
  DRAFT: "پیش‌نویس",
  PUBLISHED: "منتشرشده",
  ARCHIVED: "بایگانی",
};

function JourneyDrawer({ id, onClose }) {
  const detail = useAdminJourney(id);
  const addStep = useAddAdminJourneyStep(id);
  const publish = usePublishAdminJourney(id);
  const [stepOpen, setStepOpen] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [step, setStep] = useState({
    day_offset: "1",
    title: "",
    kind: "ARTICLE",
    sort_order: "",
    article_id: "",
    target: "",
  });

  const journey = detail.data?.journey;
  const steps = Array.isArray(detail.data?.steps) ? detail.data.steps : [];

  const submitStep = async () => {
    setFeedback(null);
    const dto = {
      day_offset: Number(step.day_offset),
      title: step.title.trim(),
      kind: step.kind,
      ...(step.sort_order !== "" ? { sort_order: Number(step.sort_order) } : {}),
      // "exactly one of article_id | target" is the SERVER's rule — the form
      // only hints at it; the backend decides.
      ...(step.article_id ? { article_id: step.article_id.trim() } : {}),
      ...(step.target.trim() ? { target: JSON.parse(step.target || "null") } : {}),
    };
    try {
      if (step.target.trim()) JSON.parse(step.target);
      await addStep.mutateAsync(dto);
      setStepOpen(false);
      setStep({ day_offset: "1", title: "", kind: "ARTICLE", sort_order: "", article_id: "", target: "" });
      setFeedback({ severity: "success", text: "گام افزوده شد." });
    } catch (error) {
      setFeedback({
        severity: "error",
        text:
          error?.response?.data?.message ||
          (error instanceof SyntaxError ? "JSON هدف نامعتبر است." : "افزودن گام ناموفق بود."),
      });
    }
  };

  const doPublish = async () => {
    setFeedback(null);
    try {
      await publish.mutateAsync();
      setFeedback({ severity: "success", text: "سفر منتشر شد." });
    } catch (error) {
      setFeedback({
        severity: "error",
        text: error?.response?.data?.message || "انتشار پذیرفته نشد (سرور تصمیم‌گیرنده است).",
      });
    }
  };

  return (
    <Drawer anchor="left" open onClose={onClose}>
      <Box sx={{ p: 3, width: 520 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">{journey?.name ?? "سفر سلامت"}</Typography>
          <IconButton onClick={onClose} aria-label="بستن">
            <CloseIcon />
          </IconButton>
        </Stack>

        {detail.isPending ? <CircularProgress sx={{ mt: 4 }} /> : null}
        {detail.isError ? (
          <Alert severity="error" sx={{ mt: 2 }}>خطا در دریافت سفر.</Alert>
        ) : null}

        {journey ? (
          <Stack spacing={2} sx={{ mt: 2 }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <Chip
                size="small"
                color={journey.status === "PUBLISHED" ? "success" : "default"}
                label={JOURNEY_STATUS[journey.status] ?? journey.status}
              />
              <Typography variant="body2" color="text.secondary">
                {journey.slug} · {journey.language}
              </Typography>
            </Stack>
            {journey.description ? (
              <Typography variant="body2">{journey.description}</Typography>
            ) : null}

            <Stack direction="row" spacing={1}>
              <Button size="small" onClick={() => setStepOpen(true)}>
                افزودن گام
              </Button>
              <Button
                size="small"
                variant="contained"
                onClick={doPublish}
                disabled={publish.isPending || journey.status === "PUBLISHED"}
              >
                {publish.isPending ? <CircularProgress size={18} /> : "انتشار"}
              </Button>
            </Stack>

            {feedback ? <Alert severity={feedback.severity}>{feedback.text}</Alert> : null}

            {steps.length === 0 ? (
              <Alert severity="info">گامی ثبت نشده — انتشار نیازمند حداقل یک گام است.</Alert>
            ) : (
              <TableContainer component={Paper} variant="outlined">
                <Table size="small" aria-label="گام‌های سفر">
                  <TableHead>
                    <TableRow>
                      <TableCell>روز</TableCell>
                      <TableCell>عنوان</TableCell>
                      <TableCell>نوع</TableCell>
                      <TableCell>ترتیب</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {steps.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>{row.day_offset.toLocaleString("fa-IR")}</TableCell>
                        <TableCell>{row.title}</TableCell>
                        <TableCell>{KIND_LABELS[row.kind] ?? row.kind}</TableCell>
                        <TableCell>
                          {row.sort_order == null ? "—" : row.sort_order.toLocaleString("fa-IR")}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Stack>
        ) : null}
      </Box>

      <Dialog open={stepOpen} onClose={() => setStepOpen(false)}>
        <DialogTitle>گام جدید</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1, minWidth: 360 }}>
            <TextField
              label="روز از شروع (۰ تا ۳۶۵)"
              type="number"
              value={step.day_offset}
              onChange={(e) => setStep({ ...step, day_offset: e.target.value })}
              inputProps={{ min: 0, max: 365 }}
            />
            <TextField
              label="عنوان"
              value={step.title}
              onChange={(e) => setStep({ ...step, title: e.target.value })}
              inputProps={{ maxLength: 160 }}
            />
            <TextField
              select
              label="نوع گام"
              value={step.kind}
              onChange={(e) => setStep({ ...step, kind: e.target.value })}
            >
              {STEP_KINDS.map((kind) => (
                <MenuItem key={kind} value={kind}>
                  {KIND_LABELS[kind]}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="ترتیب (عدد اختیاری، ۰ تا ۱۰۰۰)"
              type="number"
              value={step.sort_order}
              onChange={(e) => setStep({ ...step, sort_order: e.target.value })}
              inputProps={{ min: 0, max: 1000 }}
            />
            <TextField
              label="شناسهٔ مقاله (UUID اختیاری)"
              value={step.article_id}
              onChange={(e) => setStep({ ...step, article_id: e.target.value })}
            />
            <TextField
              label="هدف JSON (اختیاری — دقیقاً یکی از مقاله یا هدف)"
              value={step.target}
              onChange={(e) => setStep({ ...step, target: e.target.value })}
              multiline
              minRows={2}
              helperText="دقیقاً یکی از article_id یا target تنظیم شود (قاعدهٔ سمت سرور)."
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setStepOpen(false)}>انصراف</Button>
          <Button
            variant="contained"
            onClick={submitStep}
            disabled={
              !step.title.trim() ||
              step.day_offset === "" ||
              addStep.isPending ||
              (Boolean(step.target.trim()) && Boolean(step.article_id.trim()))
            }
          >
            افزودن
          </Button>
        </DialogActions>
      </Dialog>
    </Drawer>
  );
}

export default function AdminJourneysPage() {
  const journeys = useAdminJourneys();
  const create = useCreateAdminJourney();
  const [createOpen, setCreateOpen] = useState(false);
  const [drawerId, setDrawerId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [draft, setDraft] = useState({ slug: "", name: "", description: "", language: "fa" });

  const items = Array.isArray(journeys.data) ? journeys.data : [];

  const submitCreate = async () => {
    setFeedback(null);
    try {
      await create.mutateAsync({
        slug: draft.slug.trim(),
        name: draft.name.trim(),
        ...(draft.description ? { description: draft.description } : {}),
        ...(draft.language ? { language: draft.language } : {}),
      });
      setCreateOpen(false);
      setDraft({ slug: "", name: "", description: "", language: "fa" });
      setFeedback({ severity: "success", text: "سفر ساخته شد (پیش‌نویس)." });
    } catch (error) {
      setFeedback({
        severity: "error",
        text: error?.response?.data?.message || "ساخت سفر ناموفق بود.",
      });
    }
  };

  if (journeys.isPending) {
    return (
      <Box sx={{ display: "grid", placeItems: "center", py: 10 }}>
        <CircularProgress aria-label="در حال دریافت سفرها" />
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
        <Typography variant="h5" fontWeight={700}>
          سفرهای سلامت
        </Typography>
        <Button variant="contained" onClick={() => setCreateOpen(true)}>
          سفر جدید
        </Button>
      </Stack>

      {feedback ? <Alert severity={feedback.severity} sx={{ mb: 2 }}>{feedback.text}</Alert> : null}

      {items.length === 0 ? (
        <Alert severity="info">سفری ثبت نشده است.</Alert>
      ) : (
        <TableContainer component={Paper}>
          <Table size="small" aria-label="فهرست سفرها">
            <TableHead>
              <TableRow>
                <TableCell>نام</TableCell>
                <TableCell>slug</TableCell>
                <TableCell>وضعیت</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((journey) => (
                <TableRow
                  key={journey.id}
                  hover
                  sx={{ cursor: "pointer" }}
                  onClick={() => setDrawerId(journey.id)}
                >
                  <TableCell>{journey.name}</TableCell>
                  <TableCell>{journey.slug}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      color={journey.status === "PUBLISHED" ? "success" : "default"}
                      label={JOURNEY_STATUS[journey.status] ?? journey.status}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)}>
        <DialogTitle>سفر سلامت جدید</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1, minWidth: 360 }}>
            <TextField
              label="slug (لاتین، تا ۱۲۸ نویسه)"
              value={draft.slug}
              onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
              inputProps={{ maxLength: 128 }}
            />
            <TextField
              label="نام"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              inputProps={{ maxLength: 160 }}
            />
            <TextField
              label="توضیح (اختیاری)"
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              multiline
              minRows={2}
              inputProps={{ maxLength: 1000 }}
            />
            <TextField
              label="زبان"
              value={draft.language}
              onChange={(e) => setDraft({ ...draft, language: e.target.value })}
              inputProps={{ maxLength: 16 }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>انصراف</Button>
          <Button
            variant="contained"
            onClick={submitCreate}
            disabled={!draft.slug.trim() || !draft.name.trim() || create.isPending}
          >
            ساخت
          </Button>
        </DialogActions>
      </Dialog>

      {drawerId ? <JourneyDrawer id={drawerId} onClose={() => setDrawerId(null)} /> : null}
    </Box>
  );
}
