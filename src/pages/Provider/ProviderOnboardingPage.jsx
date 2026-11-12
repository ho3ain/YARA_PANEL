import { useCallback, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, Box, Button, Chip, LinearProgress, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { useAuth } from "../../context/AuthContext";
import {
  initializeProviderRegistration,
  listActiveProviderCatalog,
  readProviderRegistration,
  saveProviderRegistration,
  submitProviderRegistration,
  uploadProviderDocument,
} from "../../api/providerRegistrationApi";

const DIMENSIONS = [
  { dimension: "identity", label: "هویت", kind: "evidence", required: true, multi: false },
  { dimension: "credential", label: "مدرک حرفهای", kind: "evidence", required: true, multi: false },
  { dimension: "education", label: "تحصیلات", kind: "evidence", multi: true },
  { dimension: "practice_center", label: "مرکز فعالیت", kind: "evidence", multi: true },
  { dimension: "specialty", label: "تخصص", kind: "catalog", multi: true },
  { dimension: "subspecialty", label: "فوق تخصص", kind: "catalog", multi: true },
  { dimension: "qualification", label: "صلاحیت", kind: "catalog", multi: true },
  { dimension: "practice_location", label: "شهر یا محل فعالیت", kind: "declared", required: true, multi: false },
  { dimension: "experience", label: "سابقه فعالیت", kind: "declared", multi: true },
  { dimension: "language", label: "زبان ارائه خدمت", kind: "declared", multi: true },
  { dimension: "declared_area", label: "حوزه تجربه", kind: "declared", multi: true },
];
const DIMENSION_LABELS = Object.fromEntries(DIMENSIONS.map((d) => [d.dimension, d.label]));
const EDITABLE = ["DRAFT", "NEEDS_CORRECTION", "APPROVED"];
const CLAIM_STATUS_FA = {
  submitted: "ارسال‌شده",
  verified: "تأییدشده",
  rejected: "ردشده",
  suspended: "تعلیق",
  revoked: "ابطال",
  self_declared: "خوداظهاری",
};
const AUTH_STATUS_FA = {
  authorized: "مجاز",
  suspended: "تعلیق",
  revoked: "لغوشده",
};
const errorText = (error) => error?.status === 409
  ? "نسخه پرونده تغییر کرده است. پیش از اقدام مجدد، نسخه سرور را دوباره دریافت کنید؛ ارسال خودکار انجام نمیشود."
  : "ارتباط یا مجوز کامل نیست. نسخه سرور را دوباره دریافت کنید.";
const blankDraft = { first_name: "", last_name: "", license_number: "", claims: [] };

/** PANEL-only owner onboarding. The server owns the CAS version, immutable
 * evidence revisions, state and authority; no local draft persists or replays. */
export default function ProviderOnboardingPage() {
  const { user } = useAuth();
  const allowed = user?.role === "doctor" || user?.role === "pharmacist";
  const catalog = useQuery({ queryKey: ["provider-active-catalog", user?.role], queryFn: listActiveProviderCatalog, enabled: allowed, retry: false, staleTime: 0 });
  const [application, setApplication] = useState(null);
  const [draft, setDraft] = useState(blankDraft);
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(true);
  const [uncertain, setUncertain] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState("");
  const [dirty, setDirty] = useState(false);
  const state = application?.state ?? "DRAFT";
  const editable = EDITABLE.includes(state) && !busy && !uncertain && allowed;

  const apply = (next) => {
    setApplication(next); setDraft(next.draft ?? blankDraft); setVersion(next.version ?? 0);
    setDirty(false); setUncertain(false); setError(null);
  };
  const load = useCallback(async (first = false) => {
    setBusy(true); setError(null); setNotice("");
    try {
      if (first) await initializeProviderRegistration();
      apply(await readProviderRegistration());
    } catch (e) { setError(e); setUncertain(true); }
    finally { setBusy(false); }
  }, []);
  useEffect(() => { if (allowed) void load(true); }, [allowed, load]);

  const claimsOf = (dimension) => {
    const entries = draft.claims
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => item.dimension === dimension);
    return entries.length ? entries : [{ item: { dimension, value: "", document_ids: [] }, idx: -1 }];
  };
  const patchClaimAt = (dimension, idx, patch) => {
    setDirty(true); setNotice("");
    setDraft((current) => {
      if (idx >= 0 && idx < current.claims.length) {
        const nextClaim = { dimension, value: "", document_ids: [], ...current.claims[idx], ...patch };
        return { ...current, claims: current.claims.map((c, i) => (i === idx ? nextClaim : c)) };
      }
      const nextClaim = { dimension, value: "", document_ids: [], ...patch };
      return { ...current, claims: [...current.claims, nextClaim] };
    });
  };
  const addClaim = (dimension) => {
    setDirty(true); setNotice("");
    setDraft((current) => {
      const existing = current.claims.filter((c) => c.dimension === dimension).length;
      const toAdd = existing === 0
        ? [{ dimension, value: "", document_ids: [] }, { dimension, value: "", document_ids: [] }]
        : [{ dimension, value: "", document_ids: [] }];
      return {
        ...current,
        claims: [...current.claims, ...toAdd],
      };
    });
  };
  const removeClaim = (idx) => {
    if (idx < 0) return;
    setDirty(true); setNotice("");
    setDraft((current) => ({
      ...current,
      claims: current.claims.filter((_, i) => i !== idx),
    }));
  };
  const catalogEntries = (kind) => (catalog.data?.items ?? []).filter((item) => item.kind === kind);
  const requiresDocument = (field, item) => field.kind === "evidence" || (field.kind === "catalog" && catalogEntries(field.dimension).find((entry) => entry.entry_id === item?.catalog_entry_id)?.evidence_required);
  const upload = async (field, idx, file) => {
    if (!file || busy || uncertain || !editable) return;
    setBusy(true); setError(null); setNotice("");
    try {
      const result = await uploadProviderDocument(field.dimension, version, file);
      setVersion(result.version);
      const id = result.document.document_id;
      const existing = idx >= 0 ? (draft.claims[idx]?.document_ids ?? []) : [];
      patchClaimAt(field.dimension, idx, { document_ids: [...new Set([...existing, id])] });
      setNotice("مدرک خصوصی در سرور ثبت شد.");
    } catch (e) { setError(e); setUncertain(true); }
    finally { setBusy(false); }
  };
  const detachDocument = (dimension, idx, docId) => {
    if (!editable || idx < 0) return;
    const existing = draft.claims[idx]?.document_ids ?? [];
    patchClaimAt(dimension, idx, { document_ids: existing.filter((id) => id !== docId) });
  };
  const save = async () => {
    if (!editable || !dirty) return;
    setBusy(true); setError(null); setNotice("");
    try { apply(await saveProviderRegistration(version, draft)); setNotice("پیشنویس خصوصی در سرور ذخیره شد."); }
    catch (e) { setError(e); setUncertain(true); }
    finally { setBusy(false); }
  };
  const submit = async () => {
    if (!editable) return;
    setBusy(true); setError(null); setNotice("");
    try {
      let currentVersion = version;
      if (dirty) { const saved = await saveProviderRegistration(currentVersion, draft); apply(saved); currentVersion = saved.version; }
      apply(await submitProviderRegistration(currentVersion));
      setNotice("نسخه شواهد برای بررسی انسانی ارسال شد. هیچ صلاحیت یا انتشاری ایجاد نشد.");
    } catch (e) { setError(e); setUncertain(true); }
    finally { setBusy(false); }
  };
  const nonEmptyClaims = (dimension) => draft.claims.filter((c) => c.dimension === dimension && (c.value ?? "").trim());
  const invalid = !draft.first_name.trim() || !draft.last_name.trim() || !draft.license_number.trim()
    || DIMENSIONS.filter((f) => f.required).some((f) => nonEmptyClaims(f.dimension).length === 0)
    || DIMENSIONS.filter((f) => f.kind === "evidence").some((f) => nonEmptyClaims(f.dimension).some((c) => !c.document_ids?.length))
    || DIMENSIONS.filter((f) => f.kind === "catalog").some((f) => nonEmptyClaims(f.dimension).some((c) => !c.catalog_entry_id || (requiresDocument(f, c) && !c.document_ids?.length)));

  if (!allowed) return <Alert severity="error">این مسیر فقط برای حساب حرفهای ثبتشده در پنل است.</Alert>;
  return <Box dir="rtl" sx={{ p: { xs: 1, md: 3 } }}>
    <Typography component="h1" variant="h5">تکمیل پرونده حرفهای</Typography>
    <Alert severity="info" sx={{ my: 2 }}>ثبتنام فقط از پنل انجام میشود. پرونده، مدارک، پیشنویس و تصمیمها خصوصیاند؛ تکمیل فیلدها تأیید صلاحیت، مجوز خدمت یا انتشار عمومی ایجاد نمیکند. محل فعالیت صرفاً خوداظهاری است و نیازی به تأیید ندارد.</Alert>
    {busy && <LinearProgress aria-label="دریافت و ذخیره پرونده" />}
    {error && <Alert severity="error">{errorText(error)}</Alert>}
    {notice && <Alert severity="success">{notice}</Alert>}
    {application && <Stack spacing={1} sx={{ my: 1 }}>
      <Typography>وضعیت: {state} — ویرایش {application.revision} — نسخه {version}</Typography>
      {application.approved_revision != null && <Alert severity={application.eligible ? "success" : "warning"}>
        {`تأییدیه جاری: ویرایش ${application.approved_revision} — وضعیت صلاحیت کل: ${application.eligible ? "واجد صلاحیت فعال" : "غیرفعال / فاقد صلاحیت جاری"} (${application.eligibility_status})`}
        {state !== "APPROVED" ? " — تغییرات جدید در این پیش‌نویس جایگزین تأییدیه جاری نمی‌شوند." : " — ویرایش و ارسال مجدد بدون قطع تأییدیه جاری تا زمان تصمیم بازبین انجام می‌شود."}
      </Alert>}
    </Stack>}
    {(application?.reviews ?? []).filter((r) => r.new_state === "NEEDS_CORRECTION").slice(-1).map((r) => <Alert key={r.review_id} severity="warning">دلیل اصلاح: {r.reason}</Alert>)}
    <Stack direction="row" spacing={1} sx={{ my: 1, flexWrap: "wrap" }}>
      <Button disabled={busy} onClick={() => load(false)}>دریافت نسخه سرور</Button>
      <Button disabled={busy || uncertain || !editable || !dirty} onClick={save}>ذخیره پیشنویس در سرور</Button>
      <Button variant="contained" disabled={busy || uncertain || !editable || invalid} onClick={submit}>ذخیره و ارسال برای بررسی</Button>
    </Stack>
    {uncertain && <Alert severity="warning">تا دریافت موفق نسخه سرور، ارسال مجدد انجام نمیشود.</Alert>}
    <Stack spacing={2} sx={{ mt: 2 }}>
      {["first_name", "last_name", "license_number"].map((key) => <TextField key={key} label={key === "first_name" ? "نام" : key === "last_name" ? "نام خانوادگی" : "شماره پروانه اظهاری"} value={draft[key] ?? ""} onChange={(e) => { setDirty(true); setDraft((d) => ({ ...d, [key]: e.target.value })); }} disabled={!editable} />)}
      {catalog.isError && <Alert severity="warning">فهرست مراجع فعال دریافت نشد. ادعاهای وابسته به کاتالوگ بدون انتخاب مرجع فعال ارسال نمیشوند.</Alert>}
      {DIMENSIONS.map((field) => {
        const items = claimsOf(field.dimension);
        const options = catalogEntries(field.dimension);
        return <Box key={field.dimension} component="section" sx={{ border: 1, borderColor: "divider", p: 2, borderRadius: 1 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
            <Typography component="h2" variant="h6">{field.label}</Typography>
            {field.multi && <Button size="small" disabled={!editable} onClick={() => addClaim(field.dimension)}>{`افزودن ${field.label}`}</Button>}
          </Stack>
          <Stack spacing={2}>
            {items.map(({ item, idx }, order) => {
              const suffix = order === 0 ? "" : ` (${order + 1})`;
              const needDoc = requiresDocument(field, item);
              return <Box key={`${field.dimension}-${order}`} sx={{ pl: order > 0 ? 2 : 0, borderLeft: order > 0 ? 2 : 0, borderColor: "divider" }}>
                <Stack spacing={1}>
                  {field.kind === "catalog" && <TextField select fullWidth label={`مرجع فعال ${field.label}${suffix}`} value={item?.catalog_entry_id ?? ""} onChange={(e) => patchClaimAt(field.dimension, idx, { catalog_entry_id: e.target.value || undefined, value: options.find((o) => o.entry_id === e.target.value)?.label_fa ?? "" })} disabled={!editable || !options.length} helperText={options.length ? "فقط مدخلهای فعال و مستند قابل انتخاباند." : "مدخل فعال و مستندی ثبت نشده است."}>{options.map((entry) => <MenuItem key={entry.entry_id} value={entry.entry_id}>{entry.label_fa}</MenuItem>)}</TextField>}
                  <TextField fullWidth label={`اظهار ${field.label}${suffix}`} value={item?.value ?? ""} onChange={(e) => patchClaimAt(field.dimension, idx, { value: e.target.value })} disabled={!editable || (field.kind === "catalog" && !item?.catalog_entry_id)} required={field.required && order === 0} />
                  {needDoc && <Box sx={{ mt: 1 }}>
                    <Typography variant="caption" display="block">مدرک خصوصی: {item?.document_ids?.length ? `${item.document_ids.length} فایل ثبتشده` : "ثبت نشده"}</Typography>
                    <input type="file" accept="image/png,image/jpeg,image/webp" aria-label={`بارگذاری مدرک ${field.label}${suffix}`} disabled={!editable} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; void upload(field, idx, file); }} />
                    {!!item?.document_ids?.length && <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: "wrap" }}>
                      {item.document_ids.map((docId, docIdx) => (
                        <Chip
                          key={docId}
                          size="small"
                          label={`سند ${docIdx + 1}`}
                          onDelete={editable ? () => detachDocument(field.dimension, idx, docId) : undefined}
                        />
                      ))}
                    </Stack>}
                  </Box>}
                  {order > 0 && idx >= 0 && <Button color="error" size="small" disabled={!editable} onClick={() => removeClaim(idx)}>{`حذف مورد ${order + 1} ${field.label}`}</Button>}
                </Stack>
              </Box>;
            })}
          </Stack>
          {field.kind === "declared" && <Typography variant="caption" display="block" sx={{ mt: 1 }}>این بخش خوداظهاری است و برچسب تأییدشده نمیگیرد.</Typography>}
        </Box>;
      })}
      {(application?.claims ?? []).length > 0 && <Box component="section" sx={{ border: 1, borderColor: "divider", p: 2, borderRadius: 1 }}>
        <Typography component="h2" variant="h6" gutterBottom>وضعیت مستقل ابعاد پرونده</Typography>
        <Stack spacing={1}>
          {application.claims.map((c) => (
            <Stack key={c.claim_id} direction="row" spacing={1} alignItems="center" flexWrap="wrap">
              <Typography>{DIMENSION_LABELS[c.dimension] ?? c.dimension} (ویرایش {c.revision})</Typography>
              <Chip size="small" label={CLAIM_STATUS_FA[c.status] ?? c.status} />
              <Typography variant="caption">{c.provenance === "human_reviewed" ? "بررسی انسانی" : "خوداظهاری"}</Typography>
              {c.expires_at && <Typography variant="caption">انقضا: {new Date(c.expires_at).toLocaleDateString("fa-IR", { timeZone: "Asia/Tehran" })}</Typography>}
            </Stack>
          ))}
        </Stack>
      </Box>}
      {(application?.authorizations ?? []).length > 0 && <Box component="section" sx={{ border: 1, borderColor: "divider", p: 2, borderRadius: 1 }}>
        <Typography component="h2" variant="h6" gutterBottom>مجوزهای مستقل خدمات</Typography>
        <Stack spacing={1}>
          {application.authorizations.map((auth) => (
            <Stack key={auth.authorization_id} direction="row" spacing={1} alignItems="center" flexWrap="wrap">
              <Typography>{auth.service_name_fa} ({auth.consultation_mode})</Typography>
              <Chip size="small" label={AUTH_STATUS_FA[auth.status] ?? auth.status} color={auth.status === "authorized" ? "success" : "default"} />
              <Typography variant="caption">نسخه الزامات: {auth.requirement_version}</Typography>
              <Typography variant="caption">{auth.expires_at ? `انقضا: ${new Date(auth.expires_at).toLocaleDateString("fa-IR", { timeZone: "Asia/Tehran" })}` : "بدون تاریخ انقضای ثبت‌شده"}</Typography>
            </Stack>
          ))}
        </Stack>
      </Box>}
      {(application?.reviews ?? []).length > 0 && <Box component="section" sx={{ border: 1, borderColor: "divider", p: 2, borderRadius: 1 }}>
        <Typography component="h2" variant="h6" gutterBottom>تاریخچه بررسی</Typography>
        <Stack spacing={1}>
          {application.reviews.map((r) => (
            <Box key={r.review_id}>
              <Typography variant="body2">{r.previous_state} ← {r.new_state} (ویرایش {r.revision})</Typography>
              <Typography variant="caption">{r.reason} — {new Date(r.created_at).toLocaleString("fa-IR", { timeZone: "Asia/Tehran" })}</Typography>
            </Box>
          ))}
        </Stack>
      </Box>}
    </Stack>
  </Box>;
}
