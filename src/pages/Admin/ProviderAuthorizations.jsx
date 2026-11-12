import { useState } from "react";
import PropTypes from "prop-types";
import { useQuery } from "@tanstack/react-query";
import { Alert, Box, Button, Checkbox, FormControlLabel, LinearProgress, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { usePermission } from "../../auth/access";
import { listProviderAuthorizations, saveProviderAuthorization, listProviderRequirements } from "../../api/providerServicesApi";
const empty = () => ({ service_type_id: "", requirement_version: "", expected_version: 0, status: "authorized", claim_ids: [], expires_at: "", reason: "" });
export default function ProviderAuthorizations({ application, claims }) {
  const allowed = usePermission("provider.authorization.manage"), canReadReq = usePermission("provider.catalog.manage");
  const queue = useQuery({ queryKey: ["provider-authorizations", application.application_id], queryFn: () => listProviderAuthorizations(application.application_id), enabled: allowed, retry: false });
  const requirements = useQuery({ queryKey: ["provider-requirements"], queryFn: listProviderRequirements, enabled: allowed && canReadReq, retry: false });
  const [draft, setDraft] = useState(empty), [busy, setBusy] = useState(false), [uncertain, setUncertain] = useState(false), [error, setError] = useState(null), [done, setDone] = useState(false);
  const field = key => ({ value: draft[key], disabled: busy || uncertain, onChange: e => setDraft(d => ({ ...d, [key]: e.target.value })) });
  const reload = async () => { const result = await queue.refetch(); if (!result.error) { setDraft(empty()); setUncertain(false); setError(null); } };
  const submit = async e => {
    e.preventDefault(); setBusy(true); setError(null); setDone(false);
    try { const saved = await saveProviderAuthorization(application.application_id, { ...draft, requirement_version: Number(draft.requirement_version), expires_at: draft.expires_at || undefined, reason: draft.reason.trim() }); setDraft({ service_type_id: saved.service_type_id, requirement_version: saved.requirement_version, expected_version: saved.version, status: saved.status, claim_ids: saved.claim_ids, expires_at: saved.expires_at ?? "", reason: "" }); setDone(true); await queue.refetch(); }
    catch(e) { setError(e); setUncertain(true); } finally { setBusy(false); }
  };
  if (!allowed) return null;
  return <Box><Typography component="h2" variant="h6">مجوز مستقل هر خدمت</Typography><Alert severity="info">تأیید ثبت‌نام مجوز خدمت نیست. مجوز فقط با هویت، مدرک و صلاحیت جاری، نسخه الزامات جاری و انقضای صریح در محدوده مدارک صادر می‌شود. تغییر الزامات یا ابطال/انقضای مدرک فوراً آن را نامعتبر می‌کند.</Alert>
    {(error || queue.isError || requirements.isError) && <Alert severity="error">{(error ?? queue.error ?? requirements.error)?.status === 409 ? "نسخه یا صلاحیت تغییر کرده؛ نسخه سرور را دریافت و دوباره بررسی کنید." : "دریافت یا ذخیره مجوز خدمت انجام نشد؛ مجوز و شواهد را بررسی کنید."}</Alert>}{done && <Alert severity="success">نسخه مجوز خدمت ثبت شد.</Alert>}
    {(busy || queue.isFetching) && <LinearProgress aria-label="دریافت مجوز خدمت"/>}
    <Button disabled={busy} onClick={reload}>دریافت نسخه سرور مجوزها</Button>
    {(queue.data?.items ?? []).map(r => <Button key={r.authorization_id} disabled={busy || uncertain} onClick={() => { setDraft({ service_type_id: r.service_type_id, requirement_version: r.requirement_version, expected_version: r.version, status: r.status, claim_ids: r.claim_ids, expires_at: r.expires_at ?? "", reason: "" }); setDone(false); }}>ویرایش مجوز {r.service_type_id} — {r.status} — نسخه {r.version}</Button>)}
    <Box component="form" onSubmit={submit} sx={{ mt: 2 }}><Stack spacing={2}>
      <Button disabled={busy || uncertain} onClick={() => setDraft(empty())}>مجوز خدمت جدید</Button>
      {canReadReq ? <TextField select label="خدمت و نسخه الزامات" value={draft.service_type_id} disabled={busy || uncertain || draft.expected_version > 0} required onChange={e => { const req = requirements.data.items.find(r => r.service_type_id === e.target.value); setDraft(d => ({ ...d, service_type_id: req.service_type_id, requirement_version: req.version })); }}>{(requirements.data?.items ?? []).filter(r => r.provider_type === application.provider_type).map(r => <MenuItem key={r.requirement_id} value={r.service_type_id}>{r.description} — نسخه {r.version} ({r.status})</MenuItem>)}</TextField> : <TextField label="شناسه خدمت برای مجوز" {...field("service_type_id")} required disabled={busy || uncertain || draft.expected_version > 0}/>}
      <TextField label="نسخه الزامات بررسی‌شده" type="number" {...field("requirement_version")} inputProps={{ min: 1 }} required helperText="بازبینی مجدد لازم است؛ دریافت نسخه جدید به معنی پذیرش خودکار آن نیست."/>
      <TextField select label="وضعیت مجوز خدمت" {...field("status")}><MenuItem value="authorized">مجاز</MenuItem><MenuItem value="suspended">تعلیق</MenuItem><MenuItem value="revoked">ابطال</MenuItem></TextField>
      <Typography>مدارک و صلاحیت‌های پشتیبان از ویرایش تأییدشده</Typography>
      {claims.filter(c => c.revision === application.approved_revision && c.status === "verified").map(c => <FormControlLabel key={c.claim_id} control={<Checkbox checked={draft.claim_ids.includes(c.claim_id)} disabled={busy || uncertain} onChange={e => setDraft(d => ({ ...d, claim_ids: e.target.checked ? [...d.claim_ids, c.claim_id] : d.claim_ids.filter(id => id !== c.claim_id) }))}/>} label={`${c.dimension} — ${c.claim_id}`}/>)}
      <Typography variant="caption">{draft.claim_ids.length} ادعای پیوندخورده؛ سرور مالکیت، ویرایش، وضعیت و اعتبار فعلی را مستقل کنترل می‌کند.</Typography>
      <TextField label="پایان مجوز خدمت (ISO 8601 با منطقه زمانی)" {...field("expires_at")} helperText="اختیاری؛ فقط تاریخ واقعیِ معلوم را ثبت کنید. هیچ مدت اعتبار پیش‌فرضی ساخته نمی‌شود."/>
      <TextField label="دلیل تصمیم مجوز خدمت" {...field("reason")} multiline required inputProps={{ minLength: 3, maxLength: 1000 }}/>
      <Button type="submit" variant="contained" disabled={busy || uncertain || !draft.service_type_id || !draft.requirement_version || draft.reason.trim().length < 3}>ثبت مجوز مستند خدمت</Button>
    </Stack></Box>
    <Typography component="h3" variant="subtitle1" sx={{ mt: 2 }}>تاریخچه تغییر مجوزها</Typography>{(queue.data?.history ?? []).map(r => <Box key={r.revision_id}><Typography>نسخه {r.version} — {r.snapshot.status} — {r.reason}</Typography><Typography variant="caption">ادمین: {r.changed_by} — {new Date(r.created_at).toLocaleString("fa-IR",{timeZone:"Asia/Tehran"})}</Typography></Box>)}
  </Box>;
}
ProviderAuthorizations.propTypes = { application: PropTypes.object.isRequired, claims: PropTypes.array.isRequired };
