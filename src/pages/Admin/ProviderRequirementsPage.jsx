import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, Box, Button, LinearProgress, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { usePermission } from "../../auth/access";
import { listProviderRequirements, readProviderRequirement, saveProviderRequirement, listProviderServiceTypes } from "../../api/providerServicesApi";

const empty = () => ({ expected_version: 0, service_type_id: "", provider_type: "pharmacist", description: "", required_entry_ids: "", consultation_mode: "", duration_minutes: "", prerequisites: "", intake_schema_id: "", safety_reference: "", source_reference: "", status: "draft", reason: "" });
const errorText = e => e?.status === 409 ? "نسخه یا شرایط فعال‌سازی تغییر کرده است؛ نسخه سرور را دریافت و دوباره بررسی کنید." : e?.status === 403 ? "مجوز فعلی این عملیات وجود ندارد." : "دریافت یا ذخیره الزامات خدمت انجام نشد.";
export default function ProviderRequirementsPage() {
  const allowed = usePermission("provider.catalog.manage");
  const canReadTypes = usePermission("service_case.catalog.manage");
  const queue = useQuery({ queryKey: ["provider-requirements"], queryFn: listProviderRequirements, enabled: allowed, retry: false });
  const types = useQuery({ queryKey: ["provider-service-types"], queryFn: listProviderServiceTypes, enabled: allowed && canReadTypes, retry: false });
  const [draft, setDraft] = useState(empty), [id, setId] = useState(null), [history, setHistory] = useState([]), [busy, setBusy] = useState(false), [uncertain, setUncertain] = useState(false), [error, setError] = useState(null), [done, setDone] = useState(false);
  const field = key => ({ value: draft[key], disabled: busy || uncertain, onChange: e => setDraft(d => ({ ...d, [key]: e.target.value })) });
  const open = async next => {
    setBusy(true); setError(null); setDone(false);
    try { const { entry, history: revisions } = await readProviderRequirement(next); setId(next); setDraft({ ...entry, expected_version: entry.version, required_entry_ids: entry.required_entry_ids.join("\n"), prerequisites: entry.prerequisites.join("\n"), duration_minutes: entry.duration_minutes ?? "", intake_schema_id: entry.intake_schema_id ?? "", safety_reference: entry.safety_reference ?? "", reason: "" }); setHistory(revisions); setUncertain(false); }
    catch(e) { setError(e); setUncertain(true); } finally { setBusy(false); }
  };
  const submit = async e => {
    e.preventDefault(); setBusy(true); setError(null); setDone(false);
    try {
      const data = { expected_version: draft.expected_version, service_type_id: draft.service_type_id, provider_type: draft.provider_type, description: draft.description.trim(), required_entry_ids: draft.required_entry_ids.split(/\s+/).filter(Boolean), consultation_mode: draft.consultation_mode.trim(), prerequisites: draft.prerequisites.split("\n").map(s => s.trim()).filter(Boolean), safety_reference: draft.safety_reference.trim(), source_reference: draft.source_reference.trim(), status: draft.status, reason: draft.reason.trim(), ...(draft.duration_minutes ? { duration_minutes: Number(draft.duration_minutes) } : {}), ...(draft.intake_schema_id ? { intake_schema_id: draft.intake_schema_id.trim() } : {}) };
      const result = await saveProviderRequirement(id, data); setId(result.requirement_id); setDraft(d => ({ ...d, expected_version: result.version, reason: "" })); setDone(true); await queue.refetch(); const current = await readProviderRequirement(result.requirement_id); setHistory(current.history);
    } catch(e) { setError(e); setUncertain(true); } finally { setBusy(false); }
  };
  if (!allowed) return <Alert severity="error">مجوز فعلی این عملیات وجود ندارد.</Alert>;
  return <Box dir="rtl" sx={{ p: { xs: 1, md: 3 } }}><Typography component="h1" variant="h5">الزامات و نسخه‌های خدمت</Typography><Alert severity="info" sx={{ my: 2 }}>این کاتالوگ مستقل از تخصص است. هیچ تعریف خدمت یا قاعده بالینی پیش‌فرض تولید نمی‌شود. فعال‌سازی نیازمند خدمت مصوب فعال، مرجع واقعی، مرجع ایمنی و مراجع صلاحیت جاری است. تغییر نسخه، مجوزهای قبلی را تا بازبینی مجدد نامعتبر می‌کند.</Alert>
    {(error || queue.isError || types.isError) && <Alert severity="error">{errorText(error ?? queue.error ?? types.error)}</Alert>}{done && <Alert severity="success">نسخه الزامات خدمت ذخیره شد.</Alert>}
    {(busy || queue.isFetching) && <LinearProgress aria-label="دریافت الزامات"/>}
    <Stack direction={{ xs: "column", lg: "row" }} spacing={3}><Stack spacing={1} sx={{ flex: 1 }}><Button disabled={busy} onClick={() => queue.refetch()}>تازه‌سازی الزامات</Button>{(queue.data?.items ?? []).map(r => <Button key={r.requirement_id} disabled={busy} onClick={() => open(r.requirement_id)}>{r.description} — نسخه {r.version} ({r.status})</Button>)}{queue.data?.items?.length === 0 && <Typography>الزامی ثبت نشده است.</Typography>}{queue.data?.items?.length === 200 && <Alert severity="warning">۲۰۰ ردیف نمایش داده شده؛ فهرست ممکن است کامل نباشد.</Alert>}</Stack>
    <Box component="form" onSubmit={submit} sx={{ flex: 2 }}><Stack spacing={2}>
      <Button disabled={busy} onClick={() => {setId(null);setDraft(empty());setHistory([]);setUncertain(false);setDone(false);setError(null);}}>الزام جدید</Button>{id && <Button disabled={busy} onClick={() => open(id)}>دریافت نسخه سرور</Button>}
      {canReadTypes ? <TextField select label="خدمت مرجع" {...field("service_type_id")} disabled={!!id || busy || uncertain} required>{(types.data ?? []).map(t => <MenuItem key={t.service_type_id} value={t.service_type_id}>{t.name_fa} — نسخه {t.version} ({t.approval_status})</MenuItem>)}</TextField> : <TextField label="شناسه خدمت مرجع" {...field("service_type_id")} disabled={!!id || busy || uncertain} required helperText="مجوز فهرست کاتالوگ خدمت جداست؛ شناسه موجود را وارد کنید. سرور وجود و وضعیت آن را کنترل می‌کند."/>}
      <TextField select label="نوع ارائه‌دهنده خدمت" {...field("provider_type")} disabled={!!id || busy || uncertain}><MenuItem value="doctor">پزشک</MenuItem><MenuItem value="pharmacist">داروساز</MenuItem></TextField>
      <TextField label="شرح الزامات خدمت" {...field("description")} multiline required inputProps={{ maxLength: 3000 }}/>
      <TextField label="شناسه مراجع صلاحیت لازم؛ هر خط یک شناسه" {...field("required_entry_ids")} multiline helperText="شناسه‌های کاتالوگ تخصص/صلاحیت؛ تطابق نوع و وضعیت فعال در سرور کنترل می‌شود."/>
      <TextField label="شیوه مشاوره مستند" {...field("consultation_mode")} required inputProps={{ maxLength: 50 }}/>
      <TextField label="مدت خدمت به دقیقه؛ در صورت تعریف" {...field("duration_minutes")} type="number" inputProps={{ min: 1 }}/>
      <TextField label="پیش‌نیازها؛ هر خط یک مورد" {...field("prerequisites")} multiline/>
      <TextField label="شناسه فرم پذیرش موجود؛ اختیاری" {...field("intake_schema_id")}/>
      <TextField label="مرجع ایمنی خدمت" {...field("safety_reference")} required={draft.status === "active"} inputProps={{ maxLength: 500 }}/>
      <TextField label="مرجع واقعی الزامات" {...field("source_reference")} required inputProps={{ minLength: 3, maxLength: 500 }}/>
      <TextField select label="وضعیت الزامات" {...field("status")}><MenuItem value="draft">پیش‌نویس</MenuItem><MenuItem value="inactive">غیرفعال</MenuItem><MenuItem value="active">فعال با مرجع مصوب</MenuItem></TextField>
      <TextField label="دلیل تغییر الزامات" {...field("reason")} required multiline inputProps={{ minLength: 3, maxLength: 1000 }}/>
      <Button type="submit" variant="contained" disabled={busy || uncertain || draft.reason.trim().length < 3 || draft.source_reference.trim().length < 3 || draft.description.trim().length < 3 || !draft.service_type_id || !draft.consultation_mode.trim()}>ذخیره الزامات مستند</Button>
      <Typography component="h2" variant="h6">تاریخچه تغییر الزامات</Typography>{history.map(r => <Box key={r.revision_id}><Typography>نسخه {r.version} — {r.snapshot.status} — {r.snapshot.description}</Typography><Typography>{r.reason}</Typography><Typography>مرجع: {r.snapshot.source_reference} — ادمین: {r.changed_by}</Typography></Box>)}
    </Stack></Box></Stack></Box>;
}
