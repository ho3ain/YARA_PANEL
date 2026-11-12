import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, Box, Button, Chip, Dialog, DialogContent, DialogTitle, LinearProgress, MenuItem, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import ProfessionalActivityControl from "./ProfessionalActivityControl";
import ProviderAuthorizations from "./ProviderAuthorizations";
import { usePermission } from "../../auth/access";
import { getProviderReviewQueue, getProviderReview, decideProviderReview, getPrivateProviderDocument, getProviderPolicies, recordProviderPolicies, setProviderClaimValidity } from "../../api/providerReviewApi";

export const PROVIDER_STATE_FA = { DRAFT: "پیش‌نویس", SUBMITTED: "ارسال‌شده", REVIEW_QUEUE: "در صف بررسی", UNDER_REVIEW: "در حال بررسی", NEEDS_CORRECTION: "نیازمند اصلاح", REJECTED: "ردشده", ESCALATED: "ارجاع بررسی", APPROVED: "تأییدشده" };
const DIMENSION_FA = { identity: "هویت", credential: "مجوز حرفه‌ای", qualification: "صلاحیت", specialty: "تخصص", subspecialty: "فوق‌تخصص", declared_area: "حوزه فعالیت اظهاری", practice_location: "محل فعالیت", education: "تحصیلات", experience: "سابقه فعالیت", language: "زبان", practice_center: "مرکز فعالیت" };
const NEXT = { SUBMITTED: ["UNDER_REVIEW", "NEEDS_CORRECTION", "REJECTED", "ESCALATED"], REVIEW_QUEUE: ["UNDER_REVIEW", "NEEDS_CORRECTION", "REJECTED", "ESCALATED"], UNDER_REVIEW: ["NEEDS_CORRECTION", "REJECTED", "ESCALATED"], ESCALATED: ["UNDER_REVIEW", "NEEDS_CORRECTION", "REJECTED"], REJECTED: ["UNDER_REVIEW"] };
function errorText(error) {
  return error?.status === 403 ? "مجوز این عملیات در حال حاضر وجود ندارد." : error?.status === 409 ? "نسخه پرونده تغییر کرده است؛ پرونده را تازه‌سازی و تصمیم را دوباره بررسی کنید." : "دریافت یا ذخیره اطلاعات انجام نشد؛ دوباره تلاش کنید.";
}

/** Private submitted revisions. Backend is the only authority for decisions, validity and current permissions. */
export default function ProviderReviewsPage() {
  const [page, setPage] = useState(1);
  const [providerTypeFilter, setProviderTypeFilter] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [eligibilityFilter, setEligibilityFilter] = useState("");
  const [id, setId] = useState(null);
  const canApprove = usePermission("provider.review.approve");
  const policies = useQuery({ queryKey: ["provider-policies"], queryFn: getProviderPolicies, retry: false });
  const [policyReference, setPolicyReference] = useState("");
  const [claimDecisions, setClaimDecisions] = useState({});
  const [validityClaim, setValidityClaim] = useState(null);
  const [validity, setValidity] = useState({});
  const canWork = usePermission("provider.review.work");
  const canReadDocument = usePermission("provider.document.read");
  const activeFilters = Object.fromEntries(Object.entries({ provider_type: providerTypeFilter, state: stateFilter, eligibility_status: eligibilityFilter }).filter(([, v]) => Boolean(v)));
  const queue = useQuery({ queryKey: ["provider-reviews", page, providerTypeFilter, stateFilter, eligibilityFilter], queryFn: () => getProviderReviewQueue(page, activeFilters), retry: false });
  const detail = useQuery({ queryKey: ["provider-review", id], queryFn: () => getProviderReview(id), enabled: !!id, retry: false, gcTime: 0 });
  const [decision, setDecision] = useState("");
  const [reason, setReason] = useState("");
  const [source, setSource] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);
  const [preview, setPreview] = useState(null);
  const [previewBusy, setPreviewBusy] = useState(false);
  const previewGeneration = useRef(0);
  const urlRef = useRef(null);
  const closePreview = () => { previewGeneration.current++; if (urlRef.current) URL.revokeObjectURL(urlRef.current); urlRef.current = null; setPreview(null); setPreviewBusy(false); };
  useEffect(() => () => { previewGeneration.current++; if (urlRef.current) URL.revokeObjectURL(urlRef.current); }, []);
  const select = (next) => { closePreview(); setId(next); setDecision(""); setReason(""); setSource(""); setError(null); setDone(false); setClaimDecisions({}); setValidityClaim(null); };
  const openDocument = async (documentId) => {
    closePreview(); const generation = ++previewGeneration.current; setPreviewBusy(true); setError(null);
    try {
      const blob = await getPrivateProviderDocument(documentId);
      if (generation !== previewGeneration.current) return;
      if (!(blob instanceof Blob) || blob.type !== "image/webp") throw new Error("Unexpected document format");
      const url = URL.createObjectURL(blob); urlRef.current = url; setPreview(url);
    } catch (e) { if (generation === previewGeneration.current) setError(e); }
    finally { if (generation === previewGeneration.current) setPreviewBusy(false); }
  };
  const submit = async () => {
    setBusy(true); setError(null); setDone(false);
    try {
      await decideProviderReview(id, { expected_version: detail.data.application.version, state: decision, reason: reason.trim(), evidence_source: source.trim(), ...(decision === "APPROVED" ? { claim_decisions: detail.data.claims.map(c => ({ claim_id: c.claim_id, expected_version: c.version, ...Object.fromEntries(Object.entries(claimDecisions[c.claim_id] ?? {}).filter(([,v]) => v !== "")) })) } : {}) });
      setDecision(""); setReason(""); setSource(""); setDone(true); closePreview();
      await Promise.all([detail.refetch(), queue.refetch()]);
    } catch (e) { setError(e); } finally { setBusy(false); }
  };
  const a = detail.data?.application;
  const available = [...(NEXT[a?.state] ?? []), ...(canApprove && a?.state === "UNDER_REVIEW" ? ["APPROVED"] : [])];
  const changeClaim = (claimId, key, value) => setClaimDecisions(prev => ({ ...prev, [claimId]: { ...prev[claimId], [key]: value } }));
  const saveValidity = async () => {
    setBusy(true); setError(null); setDone(false);
    try { await setProviderClaimValidity(validityClaim.claim_id, { expected_version: validityClaim.version, ...Object.fromEntries(Object.entries(validity).filter(([,v]) => v !== "")) }); setValidityClaim(null); setDone(true); await detail.refetch(); }
    catch (e) { setError(e); } finally { setBusy(false); }
  };
  const recordPolicy = async () => {
    setBusy(true); setError(null);
    try { await recordProviderPolicies({ approval_reference: policyReference.trim() }); await policies.refetch(); setPolicyReference(""); }
    catch (e) { setError(e); } finally { setBusy(false); }
  };
  const finalIncomplete = decision === "APPROVED" && (detail.data?.claims ?? []).some(c => { const d = claimDecisions[c.claim_id]; return !d?.status; });
  const documents = Array.from(new Map((detail.data?.claims ?? []).flatMap((c) => c.document_ids.map((documentId) => [documentId, { id: documentId, dimension: c.dimension }]))).values());
  return <Box dir="rtl" sx={{ p: { xs: 1, md: 3 } }}>
    <Typography variant="h5" component="h1" gutterBottom>بررسی پرونده حرفه‌ای</Typography>
    <Alert severity="info" sx={{ mb: 2 }}>تأیید نهایی نیازمند بازبین مجاز غیر از متقاضی و تصمیم مستقل برای هر ادعاست. تاریخ پایان فقط در صورت وجود مبنای واقعی ثبت می‌شود؛ هیچ مدت اعتباری ساخته نمی‌شود. مکان خوداظهاری است؛ تکمیل مکان یا تأیید پرونده مجوز خودکار خدمت ایجاد نمی‌کند.</Alert>
    <Typography variant="body2">سیاست جاری: یک بازبین مجاز؛ مکان خصوصی خوداظهاری؛ بدون انتشار عمومی جدید؛ انقضای ادمین‌مدیریت‌شده بدون مدت اعتبار پیش‌فرض.</Typography>
    {policies.isError && <Alert severity="error">دریافت وضعیت سیاست‌ها انجام نشد. <Button onClick={() => policies.refetch()}>تلاش مجدد</Button></Alert>}
    {canApprove && <Stack spacing={1} sx={{ my: 2 }}><Typography>سیاست‌های ثبت‌شده: {policies.data?.records?.filter(p => p.status === "approved").length ?? 0} از ۴</Typography><TextField label="مرجع ثبت تصمیم‌های محصول" value={policyReference} onChange={e => setPolicyReference(e.target.value)} inputProps={{ maxLength: 500 }} disabled={busy}/><Button disabled={busy || policyReference.trim().length < 3} onClick={recordPolicy}>ثبت قابل‌انتساب سیاست‌های جاری</Button></Stack>}
    {error && <Alert severity="error" role="alert" sx={{ mb: 2 }}>{errorText(error)}</Alert>}
    {done && <Alert severity="success" role="status">تصمیم ثبت شد.</Alert>}
    <Stack direction={{ xs: "column", lg: "row" }} spacing={2} alignItems="stretch">
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" spacing={1} sx={{ mb: 1, flexWrap: "wrap" }}>
          <Button onClick={() => queue.refetch()} disabled={queue.isFetching}>تازه‌سازی صف</Button>
          <TextField select size="small" label="فیلتر نوع" value={providerTypeFilter} onChange={(e) => { setPage(1); setProviderTypeFilter(e.target.value); }} sx={{ minWidth: 110 }}>
            <MenuItem value="">همه انواع</MenuItem>
            <MenuItem value="doctor">پزشک</MenuItem>
            <MenuItem value="pharmacist">داروساز</MenuItem>
          </TextField>
          <TextField select size="small" label="فیلتر وضعیت" value={stateFilter} onChange={(e) => { setPage(1); setStateFilter(e.target.value); }} sx={{ minWidth: 130 }}>
            <MenuItem value="">همه وضعیت‌ها</MenuItem>
            {Object.entries(PROVIDER_STATE_FA).map(([key, label]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="فیلتر فعالیت" value={eligibilityFilter} onChange={(e) => { setPage(1); setEligibilityFilter(e.target.value); }} sx={{ minWidth: 130 }}>
            <MenuItem value="">همه</MenuItem>
            <MenuItem value="active">فعال</MenuItem>
            <MenuItem value="suspended">تعلیق</MenuItem>
            <MenuItem value="revoked">لغوشده</MenuItem>
          </TextField>
          <Typography aria-live="polite">{queue.data ? `${queue.data.total} پرونده` : ""}</Typography>
        </Stack>
        {queue.isFetching && <LinearProgress aria-label="دریافت صف" />}
        {queue.isError ? <Alert severity="error">{errorText(queue.error)} <Button onClick={() => queue.refetch()}>تلاش مجدد</Button></Alert> : !queue.isPending && queue.data?.items?.length === 0 ? <Alert severity="info">پرونده‌ای ثبت نشده است.</Alert> : <TableContainer><Table size="small" aria-label="صف پرونده‌های حرفه‌ای"><TableHead><TableRow><TableCell>نوع</TableCell><TableCell>وضعیت</TableCell><TableCell>صلاحیت/فعالیت</TableCell><TableCell>ویرایش</TableCell><TableCell>پرونده</TableCell></TableRow></TableHead><TableBody>{(queue.data?.items ?? []).map((row) => <TableRow key={row.application_id} selected={id === row.application_id}><TableCell>{row.provider_type === "doctor" ? "پزشک" : "داروساز"}</TableCell><TableCell>{PROVIDER_STATE_FA[row.state] ?? row.state}</TableCell><TableCell>{row.eligible ? "واجد صلاحیت" : row.eligibility_status === "revoked" ? "لغو فعالیت" : row.eligibility_status === "suspended" ? "تعلیق" : "غیرفعال"}</TableCell><TableCell>{row.revision}</TableCell><TableCell><Button disabled={busy} onClick={() => select(row.application_id)} aria-label={`مشاهده پرونده ${row.application_id}`}>مشاهده</Button></TableCell></TableRow>)}</TableBody></Table></TableContainer>}
        <Stack direction="row" spacing={1} sx={{ mt: 1 }}><Button disabled={busy || page <= 1 || queue.isFetching} onClick={() => { select(null); setPage(page - 1); }}>قبلی</Button><Typography>صفحه {page}</Typography><Button disabled={busy || queue.isFetching || !queue.data || page * 50 >= queue.data.total} onClick={() => { select(null); setPage(page + 1); }}>بعدی</Button></Stack>
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        {!id ? <Alert severity="info">یک پرونده را برای مشاهده انتخاب کنید.</Alert> : detail.isPending ? <LinearProgress aria-label="دریافت پرونده" /> : detail.isError ? <Alert severity="error">{errorText(detail.error)} <Button onClick={() => detail.refetch()}>تلاش مجدد</Button></Alert> : <Stack spacing={2}>
          <Stack direction="row" spacing={1}><Chip label={PROVIDER_STATE_FA[a.state]} /><Typography>ویرایش {a.revision}، نسخه {a.version}</Typography><Button disabled={busy} onClick={() => { closePreview(); detail.refetch(); }}>تازه‌سازی پرونده</Button></Stack>
          {detail.data.submitted ? <Box><Typography variant="h6">{detail.data.submitted.first_name} {detail.data.submitted.last_name}</Typography><Typography>شماره مجوز اظهاری: {detail.data.submitted.license_number}</Typography><Typography variant="caption">اطلاعات این بخش از نسخه ارسال‌شده است، نه پیش‌نویس بعدی متقاضی.</Typography></Box> : <Alert severity="info">این پیش‌نویس هنوز ارسال نشده است.</Alert>}
          {(detail.data.claims ?? []).map((claim) => <Box key={claim.claim_id} sx={{ p: 1, border: 1, borderColor: "divider", borderRadius: 1 }}><Typography>{DIMENSION_FA[claim.dimension]} — {claim.status}</Typography>{claim.submitted_value && <Typography variant="body2">مقدار ثبت‌شده: {claim.submitted_value}</Typography>}{claim.catalog_label_fa && <Typography variant="caption" display="block">مدخل کاتالوگ: {claim.catalog_label_fa} ({claim.catalog_status})</Typography>}<Typography variant="caption">منبع: {claim.provenance === "self_declared" ? "اظهار متقاضی؛ تأییدنشده" : "بررسی انسانی"}</Typography>
            {canApprove && claim.revision === a.approved_revision && claim.provenance === "human_reviewed" && !["practice_location","declared_area","experience","language"].includes(claim.dimension) && claim.status !== "revoked" && <Button disabled={busy} onClick={() => { setValidityClaim(claim); setValidity({ status: claim.status === "suspended" ? "suspended" : "verified", valid_from: claim.valid_from ?? "", expires_at: claim.expires_at ?? "", reason: "", evidence_source: "" }); }}>مدیریت اعتبار {DIMENSION_FA[claim.dimension]}</Button>}
            {claim.valid_from && <Typography variant="caption" display="block">از {new Date(claim.valid_from).toLocaleString("fa-IR", { timeZone: "Asia/Tehran" })} — تا {claim.expires_at ? new Date(claim.expires_at).toLocaleString("fa-IR", { timeZone: "Asia/Tehran" }) : "بدون تاریخ انقضای ثبت‌شده"}</Typography>}
          </Box>)}
          <Typography component="h2" variant="h6">مدارک خصوصی</Typography>
          {documents.length === 0 && <Typography>مدرکی در این نسخه وجود ندارد.</Typography>}
          {documents.map((doc) => <Button key={doc.id} disabled={!canReadDocument || previewBusy || busy} onClick={() => openDocument(doc.id)}>مشاهده مدرک {DIMENSION_FA[doc.dimension]}</Button>)}
          {!canReadDocument && <Alert severity="warning">مجوز مشاهده مدارک خصوصی ندارید.</Alert>}
          {previewBusy && <LinearProgress aria-label="دریافت مدرک خصوصی" />}
          {(canWork || canApprove) && available.length > 0 && <Box component="form" onSubmit={(e) => { e.preventDefault(); submit(); }}><Stack spacing={2}>
            <TextField id="provider-review-decision" select label="تصمیم" value={decision} onChange={(e) => setDecision(e.target.value)} disabled={busy} required>{available.map((state) => <MenuItem key={state} value={state}>{PROVIDER_STATE_FA[state]}</MenuItem>)}</TextField>
            {decision === "APPROVED" && (detail.data.claims ?? []).map(c => <Stack key={c.claim_id} spacing={1} sx={{ p: 1, border: 1, borderColor: "divider" }}>
              <Typography>{DIMENSION_FA[c.dimension]} — تصمیم مستقل</Typography>
              {c.submitted_value && <Typography variant="body2">متن ادعا: {c.submitted_value}{c.catalog_label_fa ? ` (کاتالوگ: ${c.catalog_label_fa})` : ""}</Typography>}
              <TextField select label={`نتیجه ${DIMENSION_FA[c.dimension]}`} value={claimDecisions[c.claim_id]?.status ?? ""} required disabled={busy} onChange={e => setClaimDecisions(prev => ({ ...prev, [c.claim_id]: { status: e.target.value } }))}>
                {(["practice_location", "declared_area", "experience", "language"].includes(c.dimension) ? [["self_declared", "خوداظهاری"]] : [["verified", "تأیید مستند"], ["rejected", "رد ادعا"]]).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
              </TextField>
              {claimDecisions[c.claim_id]?.status === "verified" && <><TextField label={`شروع اعتبار ${DIMENSION_FA[c.dimension]} (ISO 8601 با منطقه زمانی)`} placeholder="YYYY-MM-DDTHH:mm:ssZ" value={claimDecisions[c.claim_id]?.valid_from ?? ""} onChange={e => changeClaim(c.claim_id, "valid_from", e.target.value)} disabled={busy}/><TextField label={`پایان اعتبار ${DIMENSION_FA[c.dimension]} (ISO 8601 با منطقه زمانی)`} placeholder="YYYY-MM-DDTHH:mm:ssZ" value={claimDecisions[c.claim_id]?.expires_at ?? ""} onChange={e => changeClaim(c.claim_id, "expires_at", e.target.value)} disabled={busy}/></>}
            </Stack>)}
            <TextField id="provider-review-reason" label="دلیل تصمیم" multiline minRows={2} inputProps={{ maxLength: 1000 }} value={reason} onChange={(e) => setReason(e.target.value)} disabled={busy} required />
            <TextField id="provider-review-source" label="مرجع شواهد بررسی" inputProps={{ maxLength: 500 }} value={source} onChange={(e) => setSource(e.target.value)} disabled={busy} required />
            <Button type="submit" variant="contained" disabled={busy || detail.isFetching || !decision || finalIncomplete || reason.trim().length < 3 || source.trim().length < 3}>ثبت تصمیم مستند</Button>
          </Stack></Box>}
          <ProfessionalActivityControl key={`activity-${a.application_id}-${a.version}`} userId={a.user_id}/>
          <ProviderAuthorizations key={a.application_id} application={a} claims={detail.data.claims ?? []}/>
          <Typography component="h2" variant="h6">تاریخچه بررسی</Typography>
          {(detail.data.reviews ?? []).map((r) => <Box key={r.review_id} sx={{ borderBottom: 1, borderColor: "divider", pb: 1 }}><Typography>{PROVIDER_STATE_FA[r.previous_state]} ← {PROVIDER_STATE_FA[r.new_state]} — ویرایش {r.revision}</Typography><Typography>{r.reason}</Typography><Typography variant="caption">مرجع: {r.evidence_source}؛ بررسی‌کننده: {r.reviewer_id} ({r.reviewer_role})؛ {new Date(r.created_at).toLocaleString("fa-IR", { timeZone: "Asia/Tehran" })}</Typography></Box>)}
          {detail.data.reviews?.length === 200 && <Alert severity="info">۲۰۰ رکورد نخست قابل نمایش است؛ تاریخچه کامل باید از Backend دریافت شود.</Alert>}
        </Stack>}
      </Box>
    </Stack>
    <Dialog open={!!validityClaim} onClose={() => { if (!busy) setValidityClaim(null); }} fullWidth><DialogTitle>مدیریت اعتبار ادعا</DialogTitle><DialogContent><Stack spacing={2} sx={{ pt: 1 }}>
      <Alert severity="info">تاریخ اعتبار باید از مدرک و مرجع بررسی تعیین شود؛ دوره پیش‌فرض یا مهلت ارفاق وجود ندارد. احیای مدرک ابطال‌شده نیازمند ارسال مجدد است.</Alert>
      <TextField select label="وضعیت اعتبار" value={validity.status ?? "verified"} onChange={e => setValidity(v => ({ ...v, status: e.target.value }))} disabled={busy}>{[["verified", "معتبر"], ["suspended", "تعلیق"], ["revoked", "ابطال"]].map(([v,l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}</TextField>
      <TextField label="شروع اعتبار (ISO 8601)" value={validity.valid_from ?? ""} onChange={e => setValidity(v => ({ ...v, valid_from: e.target.value }))} disabled={busy}/>
      <TextField label="پایان اعتبار (ISO 8601)" value={validity.expires_at ?? ""} onChange={e => setValidity(v => ({ ...v, expires_at: e.target.value }))} disabled={busy}/>
      <TextField label="دلیل تغییر اعتبار" value={validity.reason ?? ""} onChange={e => setValidity(v => ({ ...v, reason: e.target.value }))} disabled={busy} inputProps={{ maxLength: 1000 }}/>
      <TextField label="مرجع تغییر اعتبار" value={validity.evidence_source ?? ""} onChange={e => setValidity(v => ({ ...v, evidence_source: e.target.value }))} disabled={busy} inputProps={{ maxLength: 500 }}/>
      <Button onClick={saveValidity} disabled={busy || (validity.reason?.trim().length ?? 0) < 3 || (validity.evidence_source?.trim().length ?? 0) < 3}>ثبت تغییر اعتبار</Button><Button disabled={busy} onClick={() => setValidityClaim(null)}>انصراف</Button>
    </Stack></DialogContent></Dialog>
    <Dialog open={!!preview} onClose={closePreview} fullWidth maxWidth="md"><DialogTitle>مدرک خصوصی — صرفاً برای بررسی</DialogTitle><DialogContent>{preview && <Box component="img" src={preview} alt="مدرک بارگذاری‌شده متقاضی" sx={{ maxWidth: "100%", display: "block" }} />}<Button onClick={closePreview}>بستن مدرک</Button></DialogContent></Dialog>
  </Box>;
}
