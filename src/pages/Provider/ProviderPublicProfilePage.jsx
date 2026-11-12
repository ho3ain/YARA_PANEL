import { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Checkbox, Chip, FormControlLabel, LinearProgress, Stack, TextField, Typography } from "@mui/material";
import { useAuth } from "../../context/AuthContext";
import { readPublicProfile, readPublicProviderView, savePublicProfile } from "../../api/providerRegistrationApi";

const empty = { published: false, version: 0, consent_text: "", headline: "", about: "", city: "", languages: "", experience: "", reason: "" };
const consent = "با انتشار اطلاعات نمایشی مشخصشده در نمایه عمومی موافقم و میدانم مدارک، یادداشتهای بررسی، شناسهها و اطلاعات تماس خصوصی منتشر نمیشوند.";
const message = (error) => error?.status === 409 ? "نسخه نمایه یا صلاحیت جاری تغییر کرده است. وضعیت سرور را دوباره دریافت کنید؛ ارسال خودکار انجام نمیشود." : error?.status === 403 ? "مجوز یا صلاحیت جاری کامل نیست." : "ذخیره یا دریافت انجام نشد. وضعیت سرور را دوباره دریافت کنید.";

/** Owner-controlled public projection. No auto publication and no replay. */
export default function ProviderPublicProfilePage() {
  const { user } = useAuth();
  const allowed = user?.role === "doctor" || user?.role === "pharmacist";
  const [form, setForm] = useState(empty);
  const [canPublish, setCanPublish] = useState(false);
  const [history, setHistory] = useState([]);
  const [liveProjection, setLiveProjection] = useState(null);
  const [previewNotice, setPreviewNotice] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(true);
  const [uncertain, setUncertain] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState("");
  const field = (key) => ({ value: form[key] ?? "", onChange: (e) => { setForm((d) => ({ ...d, [key]: e.target.value })); setNotice(""); }, disabled: busy || uncertain || !allowed });

  const loadLivePreview = useCallback(async (userId) => {
    if (!userId || typeof readPublicProviderView !== "function") return;
    setPreviewNotice("");
    try {
      const projection = await readPublicProviderView(userId);
      setLiveProjection(projection);
    } catch {
      setLiveProjection(null);
      setPreviewNotice("پروژکشن عمومی زنده هنوز فعال نیست یا شرایط انتشار (احراز هویت، مدرک تأییدشده، رضایت و فعالیت جاری) برقرار نیست.");
    }
  }, []);

  const apply = (data) => {
    setForm({
      published: data.published,
      version: data.version,
      consent_text: data.consent_text ?? "",
      headline: data.headline ?? "",
      about: data.about ?? "",
      city: data.city ?? "",
      languages: (data.languages ?? []).join("، "),
      experience: (data.experience ?? []).map((e) => [e.title, e.organization, e.period, e.description].filter(Boolean).join(" | ")).join("\n"),
      reason: "",
    });
    setCanPublish(Boolean(data.can_publish));
    setHistory(data.history ?? []);
    setConfirmed(Boolean(data.published));
    setUncertain(false); setError(null);
  };
  const load = useCallback(async () => {
    setBusy(true); setError(null); setNotice("");
    try {
      const data = await readPublicProfile();
      apply(data);
      if (!data.published) setLiveProjection(null);
    }
    catch (e) { setError(e); setUncertain(true); }
    finally { setBusy(false); }
  }, []);
  useEffect(() => { if (allowed) void load(); }, [allowed, load]);

  const save = async (published) => {
    if (busy || uncertain || !allowed || (published && (!canPublish || !confirmed))) return;
    setBusy(true); setError(null); setNotice("");
    const experience = form.experience.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
      const [title = "", organization = "", period = "", description = ""] = line.split("|").map((x) => x.trim());
      return { title, organization, period, description };
    });
    try {
      const result = await savePublicProfile({
        expected_version: form.version,
        published,
        consent_text: published ? consent : form.consent_text,
        headline: form.headline.trim(),
        about: form.about.trim(),
        city: form.city.trim(),
        languages: form.languages.split(/[،,\n]/).map((x) => x.trim()).filter(Boolean),
        experience,
        reason: form.reason.trim() || (published ? "انتشار نمایه با رضایت صریح" : "ذخیره یا لغو انتشار نمایه"),
      });
      apply({ ...result, history: (await readPublicProfile()).history });
      if (!published) setLiveProjection(null);
      setNotice(published ? "نمایه عمومی با رضایت صریح منتشر شد." : "تغییرات نمایه در سرور ثبت شد.");
    } catch (e) { setError(e); setUncertain(true); }
    finally { setBusy(false); }
  };
  if (!allowed) return <Alert severity="error">مدیریت نمایه عمومی فقط برای حساب حرفهای ثبتشده در پنل است.</Alert>;
  return <Box dir="rtl" sx={{ p: { xs: 1, md: 3 } }}>
    <Typography component="h1" variant="h5">نمایه عمومی حرفهای</Typography>
    <Alert severity="info" sx={{ my: 2 }}>اطلاعات تأییدشده و خوداظهاری از یکدیگر جدا و همراه منشأ نمایش داده میشوند. مدارک، شماره پروانه، نشانی دقیق، اطلاعات تماس خصوصی و یادداشتهای بررسی هرگز منتشر نمیشوند. انتشار فقط با رضایت صریح و صلاحیت جاری ممکن است و با تعلیق یا ابطال، نمایه بلافاصله مخفی میشود.</Alert>
    {busy && <LinearProgress aria-label="دریافت و ذخیره نمایه" />}
    {error && <Alert severity="error">{message(error)}</Alert>}
    {notice && <Alert severity="success">{notice}</Alert>}
    <Typography>نسخه {form.version} — {form.published ? "منتشرشده" : "منتشرنشده"} — {canPublish ? "صلاحیت جاری دارد" : "صلاحیت جاری کامل نیست"}</Typography>
    <Stack direction="row" spacing={1} sx={{ my: 1 }}>
      <Button disabled={busy} onClick={load}>دریافت وضعیت سرور</Button>
      {user?.user_id && <Button disabled={busy} variant="outlined" onClick={() => loadLivePreview(user.user_id)}>پیش‌نمایش کارت عمومی زنده</Button>}
    </Stack>
    <Stack spacing={2} sx={{ mt: 2 }}>
      <TextField label="عنوان حرفهای" {...field("headline")} inputProps={{ maxLength: 160 }} />
      <TextField label="معرفی کوتاه" multiline minRows={3} {...field("about")} inputProps={{ maxLength: 2000 }} />
      <TextField label="شهر فعالیت (خوداظهاری)" {...field("city")} inputProps={{ maxLength: 100 }} />
      <TextField label="زبانها (جدا شده با ویرگول)" {...field("languages")} />
      <TextField label="سوابق (هر خط: عنوان | سازمان | دوره | توضیح)" multiline minRows={3} {...field("experience")} />
      <TextField label="دلیل تغییر" {...field("reason")} inputProps={{ maxLength: 1000 }} />
      <FormControlLabel control={<Checkbox checked={confirmed} disabled={busy || uncertain || form.published} onChange={(e) => setConfirmed(e.target.checked)} />} label={consent} />
      <Stack direction="row" spacing={1}>
        <Button disabled={busy || uncertain} variant="outlined" onClick={() => save(false)}>ذخیره یا لغو انتشار</Button>
        <Button disabled={busy || uncertain || !canPublish || !confirmed} variant="contained" onClick={() => save(true)}>انتشار با رضایت صریح</Button>
      </Stack>
      {uncertain && <Alert severity="warning">تا دریافت موفق وضعیت سرور، درخواست دیگری ارسال نمیشود.</Alert>}
      {previewNotice && <Alert severity="info">{previewNotice}</Alert>}
      {liveProjection && <Box component="section" sx={{ border: 1, borderColor: "divider", borderRadius: 1, p: 2 }}>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ mb: 1 }}>
          <Typography component="h2" variant="h6">{liveProjection.display_name} — {liveProjection.professional_title}</Typography>
          {liveProjection.identity_and_credential_reviewed && <Chip size="small" color="success" label="هویت و مدرک بررسی‌شده" />}
        </Stack>
        <Typography variant="subtitle2" sx={{ mt: 1 }}>اطلاعات تأییدشده (بررسی انسانی)</Typography>
        <Typography variant="body2">
          تخصص‌ها: {(liveProjection.verified_information?.specialties ?? []).map((x) => x.value).join("، ") || "—"} | فوق‌تخصص‌ها: {(liveProjection.verified_information?.subspecialties ?? []).map((x) => x.value).join("، ") || "—"} | مراکز معتبر: {(liveProjection.verified_information?.practice_centers ?? []).map((x) => x.value).join("، ") || "—"}
        </Typography>
        <Typography variant="subtitle2" sx={{ mt: 1 }}>خدمات مجاز کنونی</Typography>
        {(liveProjection.authorized_services ?? []).length === 0 ? <Typography variant="body2">خدمت مجاز فعالی ثبت نشده است.</Typography> : liveProjection.authorized_services.map((s) => (
          <Typography key={s.service_id} variant="body2">{s.name} ({s.method}) — {s.description || "بدون توضیح"}</Typography>
        ))}
        <Typography variant="subtitle2" sx={{ mt: 1 }}>اطلاعات خوداظهاری (تأییدنشده)</Typography>
        <Typography variant="body2">
          {liveProjection.self_declared_information?.headline || "—"} — شهر: {liveProjection.self_declared_information?.city || "—"}
        </Typography>
      </Box>}
      <Typography component="h2" variant="h6">تاریخچه نمایشی</Typography>
      {history.map((item) => <Box key={`${item.version}-${item.created_at}`} sx={{ borderBottom: 1, borderColor: "divider", pb: 1 }}><Typography>نسخه {item.version} — {item.reason}</Typography><Typography variant="caption">{new Date(item.created_at).toLocaleString("fa-IR", { timeZone: "Asia/Tehran" })} — {item.snapshot.published ? "منتشرشده" : "خصوصی"}</Typography></Box>)}
      {history.length === 50 && <Alert severity="info">۵۰ رکورد آخر نمایش داده شده است.</Alert>}
    </Stack>
  </Box>;
}
