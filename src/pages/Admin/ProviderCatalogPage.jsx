import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, Box, Button, Checkbox, FormControlLabel, LinearProgress, MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import { usePermission } from "../../auth/access";
import { listProviderCatalog, readProviderCatalog, createProviderCatalog, updateProviderCatalog } from "../../api/providerCatalogApi";

const kinds = {
  specialty: "تخصص",
  subspecialty: "فوق تخصص",
  qualification: "صلاحیت",
  practice_center: "مرکز فعالیت معتبر",
  declared_area: "حوزه فعالیت اظهارشده",
};
const empty = () => ({ expected_version: 0, kind: "specialty", key: "", provider_type: "doctor", label_fa: "", label_en: "", parent_id: null, evidence_required: true, source_reference: "", status: "draft", reason: "" });
const message = (error) => error?.status === 409 ? "نسخه یا کلید تغییر کرده است. پیش از اقدام مجدد، نسخه سرور را دریافت کنید؛ بازپخش خودکار انجام نمی‌شود." : error?.status === 403 ? "مجوز فعلی مدیریت کاتالوگ را ندارید." : "دریافت یا ذخیره انجام نشد. نسخه سرور را دوباره دریافت کنید.";

/** Inactive reference maintenance, not authority to invent or activate an
 * official clinical taxonomy. Histories are immutable and server-attributed. */
export default function ProviderCatalogPage() {
  const allowed = usePermission("provider.catalog.manage");
  const [page, setPage] = useState(1);
  const [id, setId] = useState(null);
  const [draft, setDraft] = useState(empty);
  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const queue = useQuery({ queryKey: ["provider-catalog", page], queryFn: () => listProviderCatalog(page), enabled: allowed, retry: false });
  const field = (key) => ({ value: draft[key] ?? "", onChange: (e) => { setDraft((d) => ({ ...d, [key]: e.target.value })); setSaved(false); }, disabled: busy || uncertain });
  async function open(next) {
    setBusy(true); setError(null); setSaved(false);
    try {
      const result = await readProviderCatalog(next);
      const a = result.entry;
      setId(a.entry_id); setDraft({ expected_version: a.version, kind: a.kind, key: a.key, provider_type: a.provider_type, label_fa: a.label_fa, label_en: a.label_en, parent_id: a.parent_id, evidence_required: a.evidence_required, source_reference: a.source_reference, status: a.status, reason: "" });
      setHistory(result.history); setUncertain(false);
    } catch (e) { setError(e); setUncertain(true); }
    finally { setBusy(false); }
  }
  async function submit(e) {
    e.preventDefault(); if (busy || uncertain || !allowed) return;
    setBusy(true); setError(null); setSaved(false);
    try {
      const payload = { ...draft, label_fa: draft.label_fa.trim(), label_en: draft.label_en.trim(), source_reference: draft.source_reference.trim(), reason: draft.reason.trim(), parent_id: draft.parent_id || null };
      const result = id ? await updateProviderCatalog(id, payload) : await createProviderCatalog(payload);
      setId(result.entry_id); setDraft({ ...payload, expected_version: result.version, reason: "" });
      setSaved(true); setUncertain(false); await queue.refetch();
      const current = await readProviderCatalog(result.entry_id); setHistory(current.history);
    } catch (e) { setError(e); setUncertain(true); }
    finally { setBusy(false); }
  }
  if (!allowed) return <Alert severity="error">مجوز فعلی مدیریت کاتالوگ را ندارید.</Alert>;
  return <Box dir="rtl" sx={{ p: { xs: 1, md: 3 } }}>
    <Typography component="h1" variant="h5">کاتالوگ تخصص و صلاحیت</Typography>
    <Alert severity="info" sx={{ my: 2 }}>مدخل نامطمئن فقط پیش‌نویس یا غیرفعال می‌ماند. فعال‌سازی فقط با مرجع واقعی و تصمیم مستند ادمین مجاز است؛ هیچ مجوز خدمت یا انتشار عمومی خودکار ایجاد نمی‌کند.</Alert>
    {error && <Alert severity="error" role="alert">{message(error)}</Alert>}
    {saved && <Alert severity="success" role="status">نسخه مستند در سرور ذخیره شد.</Alert>}
    <Stack direction={{ xs: "column", lg: "row" }} spacing={3}>
      <Box sx={{ flex: 1, overflowX: "auto" }}>
        <Button disabled={busy || queue.isFetching} onClick={() => queue.refetch()}>تازه‌سازی فهرست</Button>
        {(busy || queue.isFetching) && <LinearProgress aria-label="دریافت کاتالوگ" />}
        {queue.isError ? <Alert severity="error">{message(queue.error)}</Alert> : queue.data?.total === 0 ? <Alert severity="info">مدخلی ثبت نشده است.</Alert> : <Table size="small" aria-label="فهرست کاتالوگ"><TableHead><TableRow><TableCell>عنوان</TableCell><TableCell>نوع</TableCell><TableCell>وضعیت</TableCell><TableCell>نسخه</TableCell><TableCell>عملیات</TableCell></TableRow></TableHead><TableBody>{(queue.data?.items ?? []).map((entry) => <TableRow key={entry.entry_id}><TableCell>{entry.label_fa}</TableCell><TableCell>{kinds[entry.kind]}</TableCell><TableCell>{entry.status === "draft" ? "پیش‌نویس" : entry.status === "active" ? "فعال" : "غیرفعال"}</TableCell><TableCell>{entry.version}</TableCell><TableCell><Button disabled={busy} onClick={() => open(entry.entry_id)} aria-label={`ویرایش ${entry.label_fa}`}>ویرایش و تاریخچه</Button></TableCell></TableRow>)}</TableBody></Table>}
        <Stack direction="row"><Button disabled={busy || page === 1} onClick={() => setPage(page - 1)}>قبلی</Button><Typography>صفحه {page}</Typography><Button disabled={busy || !queue.data || page * 50 >= queue.data.total} onClick={() => setPage(page + 1)}>بعدی</Button></Stack>
      </Box>
      <Box component="form" onSubmit={submit} sx={{ flex: 1, minWidth: 0 }}>
        <Stack spacing={2}>
          <Typography variant="h6">{id ? `ویرایش نسخه ${draft.expected_version}` : "مدخل جدید"}</Typography>
          <Button disabled={busy} variant="outlined" onClick={() => { setId(null); setDraft(empty()); setHistory([]); setError(null); setUncertain(false); setSaved(false); }}>مدخل جدید</Button>
          {id && <Button disabled={busy} onClick={() => open(id)}>دریافت نسخه سرور</Button>}
          <TextField id="catalog-kind" label="نوع مدخل" select {...field("kind")} disabled={!!id || busy || uncertain}>{Object.entries(kinds).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}</TextField>
          <TextField id="catalog-provider" label="نوع ارائه‌دهنده" select {...field("provider_type")} disabled={!!id || busy || uncertain}><MenuItem value="doctor">پزشک</MenuItem><MenuItem value="pharmacist">داروساز</MenuItem></TextField>
          <TextField id="catalog-key" label="کلید داخلی مدخل" required {...field("key")} disabled={!!id || busy || uncertain} inputProps={{ maxLength: 80, pattern: "[a-z][a-z0-9_]*" }} />
          <TextField id="catalog-label-fa" label="عنوان فارسی" required {...field("label_fa")} inputProps={{ maxLength: 160 }} />
          <TextField id="catalog-label-en" label="عنوان انگلیسی" {...field("label_en")} inputProps={{ maxLength: 160 }} />
          {draft.kind === "subspecialty" && <>
            {(queue.data?.items ?? []).some((i) => i.kind === "specialty" && i.provider_type === draft.provider_type) && (
              <TextField
                id="catalog-parent-select"
                label="انتخاب سریع تخصص والد"
                select
                value={draft.parent_id ?? ""}
                onChange={(e) => { setDraft((d) => ({ ...d, parent_id: e.target.value || null })); setSaved(false); }}
                disabled={busy || uncertain}
              >
                <MenuItem value="">انتخاب دستی شناسه...</MenuItem>
                {(queue.data?.items ?? [])
                  .filter((i) => i.kind === "specialty" && i.provider_type === draft.provider_type)
                  .map((sp) => (
                    <MenuItem key={sp.entry_id} value={sp.entry_id}>
                      {sp.label_fa} ({sp.status === "active" ? "فعال" : sp.status === "draft" ? "پیش‌نویس" : "غیرفعال"})
                    </MenuItem>
                  ))}
              </TextField>
            )}
            <TextField id="catalog-parent" label="شناسه تخصص والد" required {...field("parent_id")} helperText="شناسه تخصص هم‌نوع را از انتخاب بالا یا تاریخچه آن مدخل دریافت کنید؛ سرور تطابق را کنترل می‌کند." />
          </>}
          <FormControlLabel control={<Checkbox checked={draft.evidence_required} disabled={busy || uncertain} onChange={(e) => setDraft((d) => ({ ...d, evidence_required: e.target.checked }))} />} label="مدرک لازم است" />
          <TextField id="catalog-source" label="مرجع واقعی یا شرح عدم قطعیت" required multiline {...field("source_reference")} inputProps={{ minLength: 3, maxLength: 500 }} />
          <TextField id="catalog-state" label="وضعیت مرجع" select {...field("status")}><MenuItem value="draft">پیش‌نویس</MenuItem><MenuItem value="inactive">غیرفعال</MenuItem><MenuItem value="active">فعال با مرجع مستند</MenuItem></TextField>
          <TextField id="catalog-reason" label="دلیل تغییر" required multiline {...field("reason")} inputProps={{ minLength: 3, maxLength: 1000 }} />
          <Button type="submit" variant="contained" disabled={busy || uncertain || draft.reason.trim().length < 3 || !draft.label_fa.trim() || draft.source_reference.trim().length < 3}>ذخیره نسخه مستند</Button>
          {id && <Typography sx={{ overflowWrap: "anywhere" }}>{`شناسه مدخل: ${id}`}</Typography>}
          <Typography variant="h6">تاریخچه تغییرات</Typography>
          {!history.length ? <Typography>هنوز نسخه‌ای برای این انتخاب دریافت نشده است.</Typography> : history.map((revision) => <Box key={revision.revision_id} sx={{ borderBottom: 1, borderColor: "divider", pb: 1 }}><Typography>{`نسخه ${revision.version} — ${revision.snapshot.label_fa}`}</Typography><Typography>{revision.reason}</Typography><Typography>{`مرجع: ${revision.snapshot.source_reference}`}</Typography><Typography sx={{ overflowWrap: "anywhere" }}>{`ثبت‌کننده: ${revision.changed_by}`}</Typography></Box>)}
        </Stack>
      </Box>
    </Stack>
  </Box>;
}
