import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Drawer from "@mui/material/Drawer";
import FormControlLabel from "@mui/material/FormControlLabel";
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
  useAdminSegments,
  useAdminSegment,
  useAdminTaxonomyLimits,
  useDeleteAdminSegment,
  useEstimateAdminSegment,
  useUpsertAdminSegment,
} from "../../../api/hooks";

/**
 * OPS-092 — saved audience segments as a PURE consumer of
 * /content/admin/segments. The builder only SERIALIZES the backend's DSL
 * ({op:"AND"|"OR",children}|{op:"NOT",child}|{fact,value}); nothing is
 * evaluated or counted in the browser — the server's validator, estimate and
 * throttles are the only authority, and every number shown is echoed from a
 * backend response.
 */

import {
  leaf as dslLeaf,
  parseLeafValue,
  serializeSimpleRule,
} from "./audienceDsl";

function RuleBuilder({ ruleText, onRuleText, facts }) {
  const [mode, setMode] = useState("simple");
  const [op, setOp] = useState("AND");
  const [rows, setRows] = useState([{ fact: "", value: "" }]);

  const serializeSimple = () => {
    const leaves = rows
      .filter((row) => row.fact && row.value.trim())
      .map((row) => dslLeaf(row.fact, parseLeafValue(row.value)));
    const rule = serializeSimpleRule(op, leaves);
    return rule ? JSON.stringify(rule, null, 2) : "";
  };

  const useSimple = () => {
    if (mode === "simple") {
      const serialized = serializeSimple();
      if (serialized) onRuleText(serialized);
    }
    setMode(mode === "simple" ? "json" : "simple");
  };

  return (
    <Stack spacing={1}>
      <Stack direction="row" spacing={1} alignItems="center">
        <Button size="small" variant={mode === "simple" ? "contained" : "text"} disabled>
          سازندهٔ ساده
        </Button>
        <Button size="small" onClick={useSimple}>
          {mode === "simple" ? "واگذاری به JSON" : "بازگشت به سازندهٔ ساده"}
        </Button>
      </Stack>
      {mode === "simple" ? (
        <>
          <TextField
            select
            label="ترکیب شرط‌ها"
            value={op}
            onChange={(e) => setOp(e.target.value)}
            helperText='ALL → {op:"AND"} · ANY → {op:"OR"} (دقیقاً DSL بک‌اند)'
          >
            <MenuItem value="AND">همهٔ شرط‌ها (AND)</MenuItem>
            <MenuItem value="OR">هر یک از شرط‌ها (OR)</MenuItem>
          </TextField>
          {rows.map((row, index) => (
            <Stack key={index} direction="row" spacing={1}>
              <TextField
                select
                fullWidth
                label={`شرط ${index + 1}: فاکت`}
                value={row.fact}
                onChange={(e) => {
                  const next = [...rows];
                  next[index] = { ...row, fact: e.target.value };
                  setRows(next);
                }}
              >
                {(facts ?? []).map((fact) => (
                  <MenuItem key={fact} value={fact}>
                    {fact}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                fullWidth
                label='مقدار (JSON مطابق DSL، مثل {"roles":["patient"]})'
                value={row.value}
                onChange={(e) => {
                  const next = [...rows];
                  next[index] = { ...row, value: e.target.value };
                  setRows(next);
                }}
              />
              <Button
                size="small"
                onClick={() => setRows(rows.filter((_, i) => i !== index))}
                disabled={rows.length === 1}
              >
                حذف
              </Button>
            </Stack>
          ))}
          <Button
            size="small"
            onClick={() => setRows([...rows, { fact: "", value: "" }])}
          >
            افزودن شرط
          </Button>
        </>
      ) : null}
      <TextField
        label="قاعدهٔ مخاطب (JSON — سرور اعتبارسنجی می‌کند)"
        value={ruleText}
        onChange={(e) => onRuleText(e.target.value)}
        multiline
        minRows={5}
        helperText="ساختار دقیق: {op:'AND'|'OR',children} | {op:'NOT',child} | {fact,value} — ارزیابی فقط سمت سرور."
      />
      {mode === "simple" ? (
        <Button size="small" onClick={() => onRuleText(serializeSimple())}>
          به‌روزرسانی JSON از سازنده
        </Button>
      ) : null}
    </Stack>
  );
}

function SegmentDrawer({ id, onClose }) {
  const detail = useAdminSegment(id);
  const estimate = useEstimateAdminSegment(id);
  const [feedback, setFeedback] = useState(null);
  const segment = detail.data?.segment;
  const usage = detail.data?.usage;
  const est = detail.data?.estimate;

  return (
    <Drawer anchor="left" open onClose={onClose}>
      <Box sx={{ p: 3, width: 420 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">{segment?.name ?? "سگمنت"}</Typography>
          <IconButton onClick={onClose} aria-label="بستن">
            <CloseIcon />
          </IconButton>
        </Stack>
        {detail.isPending ? <CircularProgress sx={{ mt: 4 }} /> : null}
        {detail.isError ? (
          <Alert severity="error" sx={{ mt: 2 }}>
            خطا در دریافت جزئیات سگمنت.
          </Alert>
        ) : null}
        {segment ? (
          <Stack spacing={2} sx={{ mt: 2 }}>
            <Typography variant="body2" color="text.secondary">
              {segment.slug}
            </Typography>
            {segment.rule ? (
              <Paper variant="outlined" sx={{ p: 1.5 }}>
                <Typography variant="caption" color="text.secondary">
                  قاعدهٔ ذخیره‌شده (همان‌طور که سرور نگه داشته)
                </Typography>
                <Box
                  component="pre"
                  sx={{ fontSize: 12, m: 0, whiteSpace: "pre-wrap" }}
                >
                  {JSON.stringify(segment.rule)}
                </Box>
              </Paper>
            ) : null}
            <Paper variant="outlined" sx={{ p: 1.5 }}>
              <Typography variant="caption" color="text.secondary">
                برآورد (فقط نمایش؛ منبع: سرور)
              </Typography>
              <Typography variant="h6">
                {est
                  ? `${Number(est.estimated_count ?? 0).toLocaleString("fa-IR")} نفر`
                  : "—"}
              </Typography>
            </Paper>
            <Button
              variant="outlined"
              onClick={async () => {
                setFeedback(null);
                try {
                  await estimate.mutateAsync();
                  setFeedback({ severity: "success", text: "برآورد به‌روزرسانی شد." });
                } catch (error) {
                  setFeedback({
                    severity: "error",
                    text: error?.response?.data?.message || "برآورد ناموفق بود.",
                  });
                }
              }}
              disabled={estimate.isPending}
            >
              {estimate.isPending ? <CircularProgress size={18} /> : "شمارش مجدد (سرور)"}
            </Button>
            {usage ? (
              <Typography variant="body2">
                ارجاع‌ها: {usage.articles.toLocaleString("fa-IR")} مقاله ·{" "}
                {usage.campaigns.toLocaleString("fa-IR")} کمپین
              </Typography>
            ) : null}
            {feedback ? <Alert severity={feedback.severity}>{feedback.text}</Alert> : null}
          </Stack>
        ) : null}
      </Box>
    </Drawer>
  );
}

export default function AdminSegmentsPage() {
  const [enabledOnly, setEnabledOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [drawerId, setDrawerId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [draft, setDraft] = useState({
    slug: "",
    name: "",
    description: "",
    purpose: "",
    enabled: true,
    ruleText: "",
  });

  const segments = useAdminSegments({
    enabledOnly,
    page,
    perPage: 20,
  });
  const limits = useAdminTaxonomyLimits();
  const upsert = useUpsertAdminSegment();
  const remove = useDeleteAdminSegment();

  const items = Array.isArray(segments.data?.items) ? segments.data.items : [];
  const total = Number(segments.data?.total ?? 0);
  const pageCount = Math.max(1, Math.ceil(total / 20));
  const facts = limits.data?.facts_supported ?? [];

  const submitCreate = async () => {
    setFeedback(null);
    let rule;
    try {
      rule = JSON.parse(draft.ruleText);
    } catch {
      setFeedback({ severity: "error", text: "قاعدهٔ JSON معتبر نیست." });
      return;
    }
    try {
      await upsert.mutateAsync({
        slug: draft.slug.trim(),
        name: draft.name.trim(),
        ...(draft.description ? { description: draft.description } : {}),
        ...(draft.purpose ? { purpose: draft.purpose } : {}),
        enabled: draft.enabled,
        rule,
      });
      setCreateOpen(false);
      setDraft({ slug: "", name: "", description: "", purpose: "", enabled: true, ruleText: "" });
      setFeedback({ severity: "success", text: "سگمنت ذخیره شد." });
    } catch (error) {
      setFeedback({
        severity: "error",
        text: error?.response?.data?.message || "سرور قاعده را نپذیرفت.",
      });
    }
  };

  const askDelete = async (segment) => {
    setFeedback(null);
    try {
      const result = await remove.mutateAsync({ id: segment.id });
      if (result?.deleted) {
        setFeedback({ severity: "success", text: "سگمنت حذف شد." });
      } else {
        setFeedback({
          severity: "warning",
          text: `حذف انجام نشد: ${result?.reason ?? "سرور نپذیرفت"}`,
        });
      }
    } catch (error) {
      setFeedback({
        severity: "error",
        text: error?.response?.data?.message || "حذف ناموفق بود.",
      });
    }
  };

  if (segments.isPending) {
    return (
      <Box sx={{ display: "grid", placeItems: "center", py: 10 }}>
        <CircularProgress aria-label="در حال دریافت سگمنت‌ها" />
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
          سگمنت‌های مخاطب
        </Typography>
        <Button variant="contained" onClick={() => setCreateOpen(true)}>
          سگمنت جدید
        </Button>
      </Stack>

      {feedback ? <Alert severity={feedback.severity} sx={{ mb: 2 }}>{feedback.text}</Alert> : null}

      <FormControlLabel
        control={
          <Checkbox
            checked={enabledOnly}
            onChange={(e) => {
              setEnabledOnly(e.target.checked);
              setPage(1);
            }}
          />
        }
        label="فقط فعال‌ها"
        sx={{ mb: 1 }}
      />

      {items.length === 0 ? (
        <Alert severity="info">سگمنتی ثبت نشده است.</Alert>
      ) : (
        <TableContainer component={Paper}>
          <Table size="small" aria-label="فهرست سگمنت‌ها">
            <TableHead>
              <TableRow>
                <TableCell>نام</TableCell>
                <TableCell>slug</TableCell>
                <TableCell>وضعیت</TableCell>
                <TableCell> </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((segment) => (
                <TableRow key={segment.id} hover sx={{ cursor: "pointer" }} onClick={() => setDrawerId(segment.id)}>
                  <TableCell>{segment.name}</TableCell>
                  <TableCell>{segment.slug}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      color={segment.enabled ? "success" : "default"}
                      label={segment.enabled ? "فعال" : "غیرفعال"}
                    />
                  </TableCell>
                  <TableCell align="left">
                    <Button
                      size="small"
                      color="warning"
                      disabled={remove.isPending}
                      onClick={(e) => {
                        e.stopPropagation();
                        askDelete(segment);
                      }}
                    >
                      حذف
                    </Button>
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

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="md">
        <DialogTitle>سگمنت جدید</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1, minWidth: 480 }}>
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
              label="هدف/مصرف (اختیاری، تا ۳۰۰ نویسه)"
              value={draft.purpose}
              onChange={(e) => setDraft({ ...draft, purpose: e.target.value })}
              inputProps={{ maxLength: 300 }}
            />
            <RuleBuilder
              ruleText={draft.ruleText}
              onRuleText={(ruleText) => setDraft({ ...draft, ruleText })}
              facts={facts}
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={draft.enabled}
                  onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
                />
              }
              label="فعال"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>انصراف</Button>
          <Button
            variant="contained"
            onClick={submitCreate}
            disabled={
              !draft.slug.trim() || !draft.name.trim() || !draft.ruleText.trim() || upsert.isPending
            }
          >
            ذخیره
          </Button>
        </DialogActions>
      </Dialog>

      {drawerId ? <SegmentDrawer id={drawerId} onClose={() => setDrawerId(null)} /> : null}
    </Box>
  );
}
