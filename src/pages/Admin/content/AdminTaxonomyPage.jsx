import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Checkbox from "@mui/material/Checkbox";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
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
  useAdminHealthGoals,
  useAdminTags,
  useAdminTaxonomyLimits,
  useAdminTopics,
  useAdminTreatmentStages,
  useCreateAdminHealthGoal,
  useCreateAdminTag,
  useCreateAdminTopic,
  useCreateAdminTreatmentStage,
  useDeleteAdminTopic,
  useUpdateAdminTopic,
} from "../../../api/hooks";

/**
 * OPS-091 — taxonomy admin as a PURE consumer of the existing routes:
 * topics (list/create/update/delete), tags + health-goals + treatment-stages
 * (list/create only — the backend defines no mutate routes for them, so the
 * panel shows no dead edit/delete affordances). NO content_topic schema
 * change and no client-side rules; the server's delete refusal (system topic
 * / still referenced) is shown truthfully.
 */

const CODE_PATTERN = /^[A-Z0-9_]+$/; // CreateGoalDto: UPPER_SNAKE the DSL speaks

function ListFrame({ query, title, columns, rows, renderRow, action }) {
  if (query.isPending) {
    return (
      <Box sx={{ display: "grid", placeItems: "center", py: 6 }}>
        <CircularProgress aria-label={`در حال دریافت ${title}`} />
      </Box>
    );
  }
  if (query.isError) {
    return (
      <Alert severity="error">
        خطا در دریافت {title}
        <Button size="small" onClick={() => query.refetch()} sx={{ ml: 2 }}>
          تلاش دوباره
        </Button>
      </Alert>
    );
  }
  const items = Array.isArray(query.data) ? query.data : [];
  if (items.length === 0) {
    return <Alert severity="info">{title} ثبت نشده است.</Alert>;
  }
  return (
    <TableContainer component={Paper}>
      <Table size="small" aria-label={`فهرست ${title}`}>
        <TableHead>
          <TableRow>
            {columns.map((c) => (
              <TableCell key={c}>{c}</TableCell>
            ))}
            {action ? <TableCell> </TableCell> : null}
          </TableRow>
        </TableHead>
        <TableBody>{rows(items)}</TableBody>
      </Table>
    </TableContainer>
  );
}

function TopicTab() {
  const topics = useAdminTopics();
  const createTopic = useCreateAdminTopic();
  const updateTopic = useUpdateAdminTopic();
  const deleteTopic = useDeleteAdminTopic();

  const [createOpen, setCreateOpen] = useState(false);
  const [draft, setDraft] = useState({ slug: "", name: "", description: "", parent_id: "" });
  const [editing, setEditing] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const options = Array.isArray(topics.data) ? topics.data : [];

  const submitCreate = async () => {
    try {
      await createTopic.mutateAsync({
        slug: draft.slug.trim(),
        name: draft.name.trim(),
        ...(draft.description ? { description: draft.description } : {}),
        ...(draft.parent_id ? { parent_id: draft.parent_id } : {}),
      });
      setCreateOpen(false);
      setDraft({ slug: "", name: "", description: "", parent_id: "" });
      setFeedback({ severity: "success", text: "موضوع ساخته شد." });
    } catch (error) {
      setFeedback({
        severity: "error",
        text: error?.response?.data?.message || "ساخت موضوع ناموفق بود.",
      });
    }
  };

  const submitEdit = async () => {
    try {
      await updateTopic.mutateAsync({
        id: editing.id,
        name: editing.name,
        ...(editing.description ? { description: editing.description } : {}),
        ...(editing.parent_id ? { parent_id: editing.parent_id } : {}),
        enabled: editing.enabled,
      });
      setEditing(null);
      setFeedback({ severity: "success", text: "موضوع به‌روزرسانی شد." });
    } catch (error) {
      setFeedback({
        severity: "error",
        text: error?.response?.data?.message || "به‌روزرسانی ناموفق بود.",
      });
    }
  };

  const askDelete = async (topic) => {
    setFeedback(null);
    try {
      const result = await deleteTopic.mutateAsync({ id: topic.id });
      if (result?.deleted) {
        setFeedback({ severity: "success", text: "موضوع حذف شد." });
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

  return (
    <Stack spacing={2}>
      <Stack direction="row" justifyContent="flex-end">
        <Button variant="contained" onClick={() => setCreateOpen(true)}>
          موضوع جدید
        </Button>
      </Stack>
      {feedback ? <Alert severity={feedback.severity}>{feedback.text}</Alert> : null}
      <ListFrame
        query={topics}
        title="موضوع‌ها"
        columns={["نام", "شناسهٔ یکتا (slug)", "والد", "وضعیت"]}
        rows={(items) =>
          items.map((topic) => (
            <TableRow key={topic.id} hover>
              <TableCell>{topic.name}</TableCell>
              <TableCell>{topic.slug}</TableCell>
              <TableCell>{topic.parent?.name ?? "—"}</TableCell>
              <TableCell>
                <Stack direction="row" spacing={1}>
                  {topic.is_system ? <Chip size="small" label="سیستمی" /> : null}
                  <Chip
                    size="small"
                    color={topic.enabled ? "success" : "default"}
                    label={topic.enabled ? "فعال" : "غیرفعال"}
                  />
                </Stack>
              </TableCell>
              <TableCell align="left">
                <Stack direction="row" spacing={1}>
                  <Button size="small" onClick={() => setEditing({ ...topic })}>
                    ویرایش
                  </Button>
                  <Button
                    size="small"
                    color="warning"
                    disabled={topic.is_system || deleteTopic.isPending}
                    onClick={() => askDelete(topic)}
                  >
                    حذف
                  </Button>
                </Stack>
              </TableCell>
            </TableRow>
          ))
        }
      />

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)}>
        <DialogTitle>موضوع جدید</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1, minWidth: 320 }}>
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
              inputProps={{ maxLength: 120 }}
            />
            <TextField
              label="توضیح (اختیاری)"
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              multiline
              minRows={2}
              inputProps={{ maxLength: 500 }}
            />
            <TextField
              select
              label="موضوع والد (اختیاری)"
              value={draft.parent_id}
              onChange={(e) => setDraft({ ...draft, parent_id: e.target.value })}
            >
              <MenuItem value="">—</MenuItem>
              {options.map((topic) => (
                <MenuItem key={topic.id} value={topic.id}>
                  {topic.name}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>انصراف</Button>
          <Button
            variant="contained"
            onClick={submitCreate}
            disabled={!draft.slug.trim() || !draft.name.trim() || createTopic.isPending}
          >
            ساخت
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)}>
        <DialogTitle>ویرایش موضوع</DialogTitle>
        <DialogContent>
          {editing ? (
            <Stack spacing={2} sx={{ mt: 1, minWidth: 320 }}>
              <TextField label="slug (تغییرناپذیر)" value={editing.slug} disabled />
              <TextField
                label="نام"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                inputProps={{ maxLength: 120 }}
              />
              <TextField
                label="توضیح"
                value={editing.description ?? ""}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                multiline
                minRows={2}
                inputProps={{ maxLength: 500 }}
              />
              <TextField
                select
                label="موضوع والد"
                value={editing.parent_id ?? ""}
                onChange={(e) => setEditing({ ...editing, parent_id: e.target.value })}
              >
                <MenuItem value="">—</MenuItem>
                {options
                  .filter((topic) => topic.id !== editing.id)
                  .map((topic) => (
                    <MenuItem key={topic.id} value={topic.id}>
                      {topic.name}
                    </MenuItem>
                  ))}
              </TextField>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={Boolean(editing.enabled)}
                    onChange={(e) =>
                      setEditing({ ...editing, enabled: e.target.checked })
                    }
                  />
                }
                label="فعال"
              />
            </Stack>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)}>انصراف</Button>
          <Button
            variant="contained"
            onClick={submitEdit}
            disabled={!editing?.name || updateTopic.isPending}
          >
            ذخیره
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}

function CreateOnlyTab({ query, title, children, onCreate, mutation, createLabel, columns, renderCells }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (dto) => {
    setError(null);
    try {
      await onCreate(dto);
      setOpen(false);
    } catch (e) {
      setError(e?.response?.data?.message || "ثبت ناموفق بود.");
    }
  };

  return (
    <Stack spacing={2}>
      <Stack direction="row" justifyContent="flex-end">
        <Button variant="contained" onClick={() => setOpen(true)}>
          {createLabel}
        </Button>
      </Stack>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <ListFrame
        query={query}
        title={title}
        columns={columns}
        rows={(items) =>
          items.map((row) => (
            <TableRow key={row.id ?? row.code} hover>
              {renderCells(row)}
            </TableRow>
          ))
        }
      />
      <Dialog open={open} onClose={() => setOpen(false)}>
        <DialogTitle>{createLabel}</DialogTitle>
        <DialogContent>{children(submit, mutation.isPending)}</DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>انصراف</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}

function TagsTab() {
  const tags = useAdminTags();
  const createTag = useCreateAdminTag();
  const [draft, setDraft] = useState({ slug: "", name: "" });

  return (
    <CreateOnlyTab
      query={tags}
      title="برچسب‌ها"
      createLabel="برچسب جدید"
      columns={["نام", "slug"]}
      renderCells={(tag) => (
        <>
          <TableCell>{tag.name}</TableCell>
          <TableCell>{tag.slug}</TableCell>
        </>
      )}
      mutation={createTag}
      onCreate={async (dto) => {
        await createTag.mutateAsync(dto);
        setDraft({ slug: "", name: "" });
      }}
    >
      {(submit, pending) => (
        <Stack spacing={2} sx={{ mt: 1, minWidth: 320 }}>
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
            inputProps={{ maxLength: 120 }}
          />
          <Button
            variant="contained"
            onClick={() => submit({ slug: draft.slug.trim(), name: draft.name.trim() })}
            disabled={!draft.slug.trim() || !draft.name.trim() || pending}
          >
            ساخت
          </Button>
        </Stack>
      )}
    </CreateOnlyTab>
  );
}

function GoalsTab() {
  const goals = useAdminHealthGoals();
  const createGoal = useCreateAdminHealthGoal();
  const [draft, setDraft] = useState({ code: "", name: "", description: "" });

  return (
    <CreateOnlyTab
      query={goals}
      title="هدف‌های سلامت"
      createLabel="هدف سلامت جدید"
      columns={["نام", "کد (UPPER_SNAKE)", "توضیح"]}
      renderCells={(goal) => (
        <>
          <TableCell>{goal.name}</TableCell>
          <TableCell>
            <Chip size="small" label={goal.code} />
          </TableCell>
          <TableCell>{goal.description ?? "—"}</TableCell>
        </>
      )}
      mutation={createGoal}
      onCreate={async (dto) => {
        await createGoal.mutateAsync(dto);
        setDraft({ code: "", name: "", description: "" });
      }}
    >
      {(submit, pending) => (
        <Stack spacing={2} sx={{ mt: 1, minWidth: 320 }}>
          <TextField
            label="کد (حروف بزرگ انگلیسی و _ تا ۴۸ نویسه)"
            value={draft.code}
            onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
            inputProps={{ maxLength: 48 }}
            error={Boolean(draft.code) && !CODE_PATTERN.test(draft.code)}
            helperText={
              Boolean(draft.code) && !CODE_PATTERN.test(draft.code)
                ? "فقط A-Z، ارقام و ـ"
                : "همان کدی که قواعد مخاطب و تحلیل‌ها می‌خوانند."
            }
          />
          <TextField
            label="نام"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            inputProps={{ maxLength: 120 }}
          />
          <TextField
            label="توضیح (اختیاری)"
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            multiline
            minRows={2}
            inputProps={{ maxLength: 500 }}
          />
          <Button
            variant="contained"
            onClick={() =>
              submit({
                code: draft.code.trim(),
                name: draft.name.trim(),
                ...(draft.description ? { description: draft.description } : {}),
              })
            }
            disabled={
              !draft.code.trim() ||
              !draft.name.trim() ||
              !CODE_PATTERN.test(draft.code) ||
              pending
            }
          >
            ساخت
          </Button>
        </Stack>
      )}
    </CreateOnlyTab>
  );
}

function StagesTab() {
  const stages = useAdminTreatmentStages();
  const createStage = useCreateAdminTreatmentStage();
  const [draft, setDraft] = useState({ code: "", name: "", sequence: "" });

  return (
    <CreateOnlyTab
      query={stages}
      title="مرحله‌های درمان"
      createLabel="مرحلهٔ درمان جدید"
      columns={["نام", "کد", "ترتیب"]}
      renderCells={(stage) => (
        <>
          <TableCell>{stage.name}</TableCell>
          <TableCell>
            <Chip size="small" label={stage.code} />
          </TableCell>
          <TableCell>
            {stage.sequence == null ? "—" : stage.sequence.toLocaleString("fa-IR")}
          </TableCell>
        </>
      )}
      mutation={createStage}
      onCreate={async (dto) => {
        await createStage.mutateAsync(dto);
        setDraft({ code: "", name: "", sequence: "" });
      }}
    >
      {(submit, pending) => (
        <Stack spacing={2} sx={{ mt: 1, minWidth: 320 }}>
          <TextField
            label="کد (تا ۴۸ نویسه)"
            value={draft.code}
            onChange={(e) => setDraft({ ...draft, code: e.target.value })}
            inputProps={{ maxLength: 48 }}
          />
          <TextField
            label="نام"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            inputProps={{ maxLength: 120 }}
          />
          <TextField
            label="ترتیب (عدد، اختیاری)"
            type="number"
            value={draft.sequence}
            onChange={(e) => setDraft({ ...draft, sequence: e.target.value })}
          />
          <Button
            variant="contained"
            onClick={() =>
              submit({
                code: draft.code.trim(),
                name: draft.name.trim(),
                ...(draft.sequence !== "" ? { sequence: Number(draft.sequence) } : {}),
              })
            }
            disabled={!draft.code.trim() || !draft.name.trim() || pending}
          >
            ساخت
          </Button>
        </Stack>
      )}
    </CreateOnlyTab>
  );
}

export default function AdminTaxonomyPage() {
  const [tab, setTab] = useState(0);
  const limits = useAdminTaxonomyLimits();

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Typography variant="h5" fontWeight={700} sx={{ mb: 1 }}>
        تاکسونومی محتوا
      </Typography>
      {limits.data ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          بودجهٔ قواعد مخاطب (سمت سرور): حداکثر عمق {limits.data.max_rule_depth}،
          حداکثر اندازهٔ گروه {limits.data.max_group_size}، حداکثر گزاره‌ها{" "}
          {limits.data.max_predicates}
        </Alert>
      ) : null}
      <Paper sx={{ mb: 2 }}>
        <Tabs value={tab} onChange={(_, next) => setTab(next)}>
          <Tab label="موضوع‌ها" />
          <Tab label="برچسب‌ها" />
          <Tab label="هدف‌های سلامت" />
          <Tab label="مرحله‌های درمان" />
        </Tabs>
      </Paper>
      {tab === 0 ? <TopicTab /> : null}
      {tab === 1 ? <TagsTab /> : null}
      {tab === 2 ? <GoalsTab /> : null}
      {tab === 3 ? <StagesTab /> : null}
    </Box>
  );
}
