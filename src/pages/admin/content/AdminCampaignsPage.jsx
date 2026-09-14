import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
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
  useAdminCampaignAnalytics,
  useAdminCampaign,
  useAdminCampaigns,
  useAdminSegments,
  useChangeAdminCampaignStatus,
  useCreateAdminCampaign,
  useRunAdminCampaignActivation,
  useScheduleAdminCampaign,
} from "../../../api/hooks";

/**
 * OPS-092 — campaign admin as a PURE consumer of /content/admin/campaigns.
 * - The lifecycle below is a COPY of the server's transition map used ONLY to
 *   decide which buttons exist; every attempt is decided by the backend
 *   (ACTIVE is reachable only through its activation gate).
 * - Analytics are the REAL GET :id/analytics numbers, echoed verbatim —
 *   nothing is derived, forecasted or embellished in the panel.
 * - There is no delivery anywhere in this domain; the panel never says
 *   "sent" or "reach per person" (the backend vocabulary stops at state).
 */

const SERVER_TRANSITIONS = {
  DRAFT: ["READY", "CANCELED"],
  READY: ["DRAFT", "SCHEDULED", "ACTIVE", "CANCELED"],
  SCHEDULED: ["ACTIVE", "DRAFT", "CANCELED"],
  ACTIVE: ["PAUSED", "COMPLETED", "CANCELED"],
  PAUSED: ["ACTIVE", "COMPLETED", "CANCELED"],
  COMPLETED: [],
  CANCELED: [],
};

const STATUS_LABELS = {
  DRAFT: "پیش‌نویس",
  READY: "آماده",
  SCHEDULED: "زمان‌بندی‌شده",
  ACTIVE: "فعال",
  PAUSED: "مکث‌شده",
  COMPLETED: "پایان‌یافته",
  CANCELED: "لغوشده",
};

const STATUS_COLORS = {
  DRAFT: "default",
  READY: "info",
  SCHEDULED: "secondary",
  ACTIVE: "success",
  PAUSED: "warning",
  COMPLETED: "default",
  CANCELED: "default",
};

const PLACEMENTS = [
  "HOME_TOP",
  "HOME_CARD",
  "READER_HEADER",
  "JOURNEY_PROMPT",
  "MEDICATION_SCREEN",
];

const PLACEMENT_LABELS = {
  HOME_TOP: "بالای خانه",
  HOME_CARD: "کارت خانه",
  READER_HEADER: "سربرگ خواننده",
  JOURNEY_PROMPT: "ارهٔ سفر",
  MEDICATION_SCREEN: "صفحهٔ دارو",
};

function CampaignDrawer({ id, onClose }) {
  const detail = useAdminCampaign(id);
  const status = useChangeAdminCampaignStatus(id);
  const schedule = useScheduleAdminCampaign(id);
  const analytics = useAdminCampaignAnalytics(id);
  const [feedback, setFeedback] = useState(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [window_, setWindow_] = useState({ start_at: "", end_at: "", timezone: "" });
  const [note, setNote] = useState("");

  const campaign = detail.data?.campaign;
  const activation = detail.data?.activation;
  const est = detail.data?.estimate;

  const changeStatus = async (next) => {
    setFeedback(null);
    try {
      await status.mutateAsync({ status: next, ...(note ? { note } : {}) });
      setFeedback({ severity: "success", text: "وضعیت به‌روزرسانی شد." });
    } catch (error) {
      setFeedback({
        severity: "error",
        text: error?.response?.data?.message || "تغییر وضعیت پذیرفته نشد.",
      });
    }
  };

  const submitSchedule = async () => {
    setFeedback(null);
    try {
      await schedule.mutateAsync({
        ...(window_.start_at ? { start_at: new Date(window_.start_at).toISOString() } : {}),
        ...(window_.end_at ? { end_at: new Date(window_.end_at).toISOString() } : {}),
        ...(window_.timezone ? { timezone: window_.timezone } : {}),
      });
      setScheduleOpen(false);
      setFeedback({ severity: "success", text: "پنجرهٔ زمانی ثبت شد." });
    } catch (error) {
      setFeedback({
        severity: "error",
        text: error?.response?.data?.message || "زمان‌بندی پذیرفته نشد.",
      });
    }
  };

  const telemetry = analytics.data?.telemetry;

  return (
    <Drawer anchor="left" open onClose={onClose}>
      <Box sx={{ p: 3, width: 480 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">{campaign?.name ?? "کمپین"}</Typography>
          <IconButton onClick={onClose} aria-label="بستن">
            <CloseIcon />
          </IconButton>
        </Stack>

        {detail.isPending ? <CircularProgress sx={{ mt: 4 }} /> : null}
        {detail.isError ? (
          <Alert severity="error" sx={{ mt: 2 }}>خطا در دریافت کمپین.</Alert>
        ) : null}

        {campaign ? (
          <Stack spacing={2} sx={{ mt: 2 }}>
            <Chip
              size="small"
              color={STATUS_COLORS[campaign.status] ?? "default"}
              label={STATUS_LABELS[campaign.status] ?? campaign.status}
            />
            <Typography variant="body2" color="text.secondary">
              {campaign.slug} · {PLACEMENT_LABELS[campaign.placement] ?? campaign.placement}
            </Typography>
            {campaign.objective ? (
              <Typography variant="body2">هدف: {campaign.objective}</Typography>
            ) : null}

            {activation ? (
              <Alert severity={activation.ready ? "success" : "warning"}>
                {activation.ready
                  ? "گیت فعال‌سازی: آماده."
                  : `مانع‌های فعال‌سازی: ${activation.blockers.join(" · ")}`}
              </Alert>
            ) : null}

            <Paper variant="outlined" sx={{ p: 1.5 }}>
              <Typography variant="caption" color="text.secondary">
                برآورد مخاطب (فقط نمایش؛ منبع: سرور)
              </Typography>
              <Typography variant="h6">
                {est
                  ? `${Number(est.estimated_count ?? 0).toLocaleString("fa-IR")} نفر`
                  : "—"}
              </Typography>
            </Paper>

            <Typography variant="subtitle2">اقدامات وضعیت (تصمیم با سرور)</Typography>
            <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", gap: 1 }}>
              {(SERVER_TRANSITIONS[campaign.status] ?? []).map((next) => (
                <Button
                  key={next}
                  size="small"
                  variant={next === "ACTIVE" ? "contained" : "outlined"}
                  onClick={() => changeStatus(next)}
                  disabled={status.isPending}
                >
                  {STATUS_LABELS[next]}
                </Button>
              ))}
              <Button size="small" onClick={() => setScheduleOpen(true)}>
                پنجرهٔ زمانی
              </Button>
            </Stack>
            <TextField
              label="یادداشت تغییر وضعیت (اختیاری)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              size="small"
              inputProps={{ maxLength: 300 }}
            />

            <Divider />
            <Typography variant="subtitle2">تحلیل واقعی (از تعامل ثبت‌شده)</Typography>
            <Button size="small" onClick={() => analytics.refetch()} disabled={analytics.isFetching}>
              {analytics.isFetching ? <CircularProgress size={16} /> : "دریافت تحلیل"}
            </Button>
            {analytics.isError ? (
              <Alert severity="warning">
                تحلیل از قرارداد فعلی بک‌اند در دسترس نیست.
              </Alert>
            ) : null}
            {telemetry ? (
              <Table size="small">
                <TableBody>
                  <TableRow>
                    <TableCell>نمایش (Impressions)</TableCell>
                    <TableCell align="left">
                      {Number(telemetry.impressions_total ?? 0).toLocaleString("fa-IR")}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>خوانندگان دیده‌کننده</TableCell>
                    <TableCell align="left">
                      {Number(telemetry.impressions_readers ?? 0).toLocaleString("fa-IR")}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>کلیک</TableCell>
                    <TableCell align="left">
                      {Number(telemetry.clicks ?? 0).toLocaleString("fa-IR")}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>بستن (Dismiss)</TableCell>
                    <TableCell align="left">
                      {Number(telemetry.dismissals ?? 0).toLocaleString("fa-IR")}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            ) : null}

            {feedback ? <Alert severity={feedback.severity}>{feedback.text}</Alert> : null}
          </Stack>
        ) : null}
      </Box>

      <Dialog open={scheduleOpen} onClose={() => setScheduleOpen(false)}>
        <DialogTitle>پنجرهٔ زمانی کمپین</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1, minWidth: 320 }}>
            <TextField
              fullWidth
              type="datetime-local"
              label="شروع (اختیاری)"
              value={window_.start_at}
              onChange={(e) => setWindow_({ ...window_, start_at: e.target.value })}
            />
            <TextField
              fullWidth
              type="datetime-local"
              label="پایان (اختیاری)"
              value={window_.end_at}
              onChange={(e) => setWindow_({ ...window_, end_at: e.target.value })}
            />
            <TextField
              fullWidth
              label="منطقهٔ زمانی (اختیاری، مثل Asia/Tehran)"
              value={window_.timezone}
              onChange={(e) => setWindow_({ ...window_, timezone: e.target.value })}
              inputProps={{ maxLength: 64 }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setScheduleOpen(false)}>انصراف</Button>
          <Button variant="contained" onClick={submitSchedule} disabled={schedule.isPending}>
            ثبت
          </Button>
        </DialogActions>
      </Dialog>
    </Drawer>
  );
}

export default function AdminCampaignsPage() {
  const [status, setStatus] = useState("");
  const [placement, setPlacement] = useState("");
  const [page, setPage] = useState(1);
  const [drawerId, setDrawerId] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [draft, setDraft] = useState({
    slug: "",
    name: "",
    description: "",
    objective: "",
    placement: "HOME_CARD",
    article_id: "",
    segment_id: "",
    impression_cap_per_user_daily: "",
  });

  const campaigns = useAdminCampaigns({
    page,
    perPage: 20,
    ...(status ? { status } : {}),
    ...(placement ? { placement } : {}),
  });
  const segments = useAdminSegments({ page: 1, perPage: 100 });
  const create = useCreateAdminCampaign();
  const activationRun = useRunAdminCampaignActivation();

  const items = Array.isArray(campaigns.data?.items) ? campaigns.data.items : [];
  const total = Number(campaigns.data?.total ?? 0);
  const pageCount = Math.max(1, Math.ceil(total / 20));

  const submitCreate = async () => {
    setFeedback(null);
    try {
      await create.mutateAsync({
        slug: draft.slug.trim(),
        name: draft.name.trim(),
        ...(draft.description ? { description: draft.description } : {}),
        ...(draft.objective ? { objective: draft.objective } : {}),
        placement: draft.placement,
        ...(draft.article_id ? { article_id: draft.article_id } : {}),
        ...(draft.segment_id ? { segment_id: draft.segment_id } : {}),
        ...(draft.impression_cap_per_user_daily !== ""
          ? { impression_cap_per_user_daily: Number(draft.impression_cap_per_user_daily) }
          : {}),
      });
      setCreateOpen(false);
      setFeedback({ severity: "success", text: "کمپین به‌صورت پیش‌نویس ساخته شد." });
    } catch (error) {
      setFeedback({
        severity: "error",
        text: error?.response?.data?.message || "ساخت کمپین ناموفق بود.",
      });
    }
  };

  const runActivation = async () => {
    setFeedback(null);
    try {
      await activationRun.mutateAsync();
      setFeedback({ severity: "success", text: "چرخهٔ فعال‌سازی اجرا شد." });
    } catch (error) {
      setFeedback({
        severity: "error",
        text: error?.response?.data?.message || "اجرای چرخه ناموفق بود.",
      });
    }
  };

  if (campaigns.isPending) {
    return (
      <Box sx={{ display: "grid", placeItems: "center", py: 10 }}>
        <CircularProgress aria-label="در حال دریافت کمپین‌ها" />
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
          کمپین‌های محتوا
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button onClick={runActivation} disabled={activationRun.isPending}>
            اجرای چرخهٔ فعال‌سازی
          </Button>
          <Button variant="contained" onClick={() => setCreateOpen(true)}>
            کمپین جدید
          </Button>
        </Stack>
      </Stack>

      {feedback ? <Alert severity={feedback.severity} sx={{ mb: 2 }}>{feedback.text}</Alert> : null}

      <Paper sx={{ p: 2, mb: 2 }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
          <TextField
            select
            fullWidth
            label="وضعیت"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <MenuItem value="">همه</MenuItem>
            {Object.keys(SERVER_TRANSITIONS).map((s) => (
              <MenuItem key={s} value={s}>
                {STATUS_LABELS[s]}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            fullWidth
            label="جایگاه"
            value={placement}
            onChange={(e) => {
              setPlacement(e.target.value);
              setPage(1);
            }}
          >
            <MenuItem value="">همه</MenuItem>
            {PLACEMENTS.map((p) => (
              <MenuItem key={p} value={p}>
                {PLACEMENT_LABELS[p]}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      </Paper>

      {items.length === 0 ? (
        <Alert severity="info">کمپینی با این فیلترها یافت نشد.</Alert>
      ) : (
        <TableContainer component={Paper}>
          <Table size="small" aria-label="فهرست کمپین‌ها">
            <TableHead>
              <TableRow>
                <TableCell>نام</TableCell>
                <TableCell>جایگاه</TableCell>
                <TableCell>وضعیت</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((campaign) => (
                <TableRow
                  key={campaign.id}
                  hover
                  sx={{ cursor: "pointer" }}
                  onClick={() => setDrawerId(campaign.id)}
                >
                  <TableCell>{campaign.name}</TableCell>
                  <TableCell>
                    {PLACEMENT_LABELS[campaign.placement] ?? campaign.placement}
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      color={STATUS_COLORS[campaign.status] ?? "default"}
                      label={STATUS_LABELS[campaign.status] ?? campaign.status}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {pageCount > 1 ? (
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 2 }}>
          <Button size="small" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            قبلی
          </Button>
          <Typography variant="body2">
            صفحهٔ {page.toLocaleString("fa-IR")} از {pageCount.toLocaleString("fa-IR")}
          </Typography>
          <Button size="small" disabled={page >= pageCount} onClick={() => setPage(page + 1)}>
            بعدی
          </Button>
        </Stack>
      ) : null}

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)}>
        <DialogTitle>کمپین جدید (همیشه با وضعیت پیش‌نویس)</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1, minWidth: 420 }}>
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
              label="هدف کمپین (اختیاری، تا ۳۰۰ نویسه)"
              value={draft.objective}
              onChange={(e) => setDraft({ ...draft, objective: e.target.value })}
              inputProps={{ maxLength: 300 }}
            />
            <TextField
              select
              label="جایگاه"
              value={draft.placement}
              onChange={(e) => setDraft({ ...draft, placement: e.target.value })}
            >
              {PLACEMENTS.map((p) => (
                <MenuItem key={p} value={p}>
                  {PLACEMENT_LABELS[p]}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="شناسهٔ مقاله (UUID اختیاری)"
              value={draft.article_id}
              onChange={(e) => setDraft({ ...draft, article_id: e.target.value })}
            />
            <TextField
              select
              label="سگمنت مخاطب (اختیاری)"
              value={draft.segment_id}
              onChange={(e) => setDraft({ ...draft, segment_id: e.target.value })}
            >
              <MenuItem value="">—</MenuItem>
              {(Array.isArray(segments.data?.items) ? segments.data.items : []).map((seg) => (
                <MenuItem key={seg.id} value={seg.id}>
                  {seg.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="سقف نمایش روزانه برای هر کاربر (۰ تا ۲۰؛ خالی = پیش‌فرض سرور)"
              type="number"
              value={draft.impression_cap_per_user_daily}
              onChange={(e) =>
                setDraft({ ...draft, impression_cap_per_user_daily: e.target.value })
              }
              inputProps={{ min: 0, max: 20 }}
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

      {drawerId ? <CampaignDrawer id={drawerId} onClose={() => setDrawerId(null)} /> : null}
    </Box>
  );
}
