import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, Box, Button, Checkbox, FormControlLabel, LinearProgress, MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import { usePermission } from "../../auth/access";
import { listProviderCatalog, readProviderCatalog, createProviderCatalog, updateProviderCatalog } from "../../api/providerCatalogApi";

const kinds = {
  specialty: "تخصص اصلی",
  subspecialty: "فوق تخصص و فلوشیپ",
  qualification: "صلاحیت بالینی",
  practice_center: "مرکز فعالیت معتبر",
  declared_area: "حوزه فعالیت اظهارشده",
};

const professionsList = [
  { code: "PR-MED", label: "پزشکی و جراحی (عمومی، متخصصان، فوق‌تخصص و فلوشیپ)" },
  { code: "PR-DEN", label: "دندان‌پزشکی و جراحی دهان و فک و صورت" },
  { code: "PR-PHA", label: "داروسازی و علوم دارویی" },
  { code: "PR-NUR", label: "پرستاری و مراقبت‌های تخصصی بالینی" },
  { code: "PR-MID", label: "مامایی و سلامت باروری" },
  { code: "PR-PT", label: "فیزیوتراپی و طب فیزیکی" },
  { code: "PR-OT", label: "کاردرمانی" },
  { code: "PR-SLP", label: "گفتاردرمانی و اختلالات بلع و صوت" },
  { code: "PR-PSYCH", label: "روان‌شناسی بالینی و سلامت" },
  { code: "PR-NUT", label: "علوم تغذیه و رژیم‌درمانی بالینی" },
  { code: "PR-MLT", label: "علوم آزمایشگاهی بالینی و پاتوبیولوژی" },
  { code: "PR-MIT", label: "فناوری تصویربرداری پزشکی و رادیوتکنولوژی" },
  { code: "PR-OPT", label: "بینایی‌سنجی (اپتومتری)" },
  { code: "PR-AUD", label: "شنوایی‌شناسی (ادیولوژی)" },
  { code: "PR-PROSTH", label: "ارتز و پروتز و ارتوپدی فنی" },
  { code: "PR-EMT", label: "فوریت‌های پزشکی و خدمات پیش‌بیمارستانی" },
];

const empty = () => ({
  expected_version: 0,
  kind: "specialty",
  key: "",
  profession_code: "PR-MED",
  provider_type: "doctor",
  label_fa: "",
  label_en: "",
  parent_id: null,
  evidence_required: true,
  source_reference: "",
  status: "draft",
  reason: "",
});

const message = (error) =>
  error?.status === 409
    ? "نسخه یا کلید تغییر کرده است. پیش از اقدام مجدد، نسخه سرور را دریافت کنید؛ بازپخش خودکار انجام نمی‌شود."
    : error?.status === 403
    ? "مجوز فعلی مدیریت کاتالوگ را ندارید."
    : "دریافت یا ذخیره انجام نشد. نسخه سرور را دوباره دریافت کنید.";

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

  const queue = useQuery({
    queryKey: ["provider-catalog", page],
    queryFn: () => listProviderCatalog(page),
    enabled: allowed,
    retry: false,
  });

  const field = (key) => ({
    value: draft[key] ?? "",
    onChange: (e) => {
      setDraft((d) => ({ ...d, [key]: e.target.value }));
      setSaved(false);
    },
    disabled: busy || uncertain,
  });

  async function open(next) {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const result = await readProviderCatalog(next);
      const a = result.entry;
      setId(a.entry_id);
      setDraft({
        expected_version: a.version,
        kind: a.kind,
        key: a.key,
        profession_code: a.profession_code || "PR-MED",
        provider_type: a.provider_type,
        label_fa: a.label_fa,
        label_en: a.label_en,
        parent_id: a.parent_id,
        evidence_required: a.evidence_required,
        source_reference: a.source_reference,
        status: a.status,
        reason: "",
      });
      setHistory(result.history);
      setUncertain(false);
    } catch (e) {
      setError(e);
      setUncertain(true);
    } finally {
      setBusy(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    if (busy || uncertain || !allowed) return;
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const payload = {
        ...draft,
        label_fa: draft.label_fa.trim(),
        label_en: draft.label_en.trim(),
        source_reference: draft.source_reference.trim(),
        reason: draft.reason.trim(),
        parent_id: draft.parent_id || null,
      };
      const result = id
        ? await updateProviderCatalog(id, payload)
        : await createProviderCatalog(payload);
      setId(result.entry_id);
      setDraft({ ...payload, expected_version: result.version, reason: "" });
      setSaved(true);
      setUncertain(false);
      await queue.refetch();
      const current = await readProviderCatalog(result.entry_id);
      setHistory(current.history);
    } catch (e) {
      setError(e);
      setUncertain(true);
    } finally {
      setBusy(false);
    }
  }

  if (!allowed)
    return <Alert severity="error">مجوز فعلی مدیریت کاتالوگ را ندارید.</Alert>;

  return (
    <Box dir="rtl" sx={{ p: { xs: 1, md: 3 } }}>
      <Typography component="h1" variant="h5">
        کاتالوگ حرفه‌ها، تخصص‌ها و صلاحیت‌های بالینی
      </Typography>
      <Alert severity="info" sx={{ my: 2 }}>
        پایگاه دانش رسمی و مرجع ۱۶ رده حرفه‌ای نظام سلامت، تخصص‌ها و صلاحیت‌های بالینی ارائه‌دهندگان یارا. فعال‌سازی فقط با مرجع رسمی نظام پزشکی/پرستاری و مستندات معتبر مجاز است.
      </Alert>
      {error && <Alert severity="error" role="alert">{message(error)}</Alert>}
      {saved && <Alert severity="success" role="status">نسخه مستند در سرور ذخیره شد.</Alert>}
      <Stack direction={{ xs: "column", lg: "row" }} spacing={3}>
        <Box sx={{ flex: 1, overflowX: "auto" }}>
          <Button disabled={busy || queue.isFetching} onClick={() => queue.refetch()}>
            تازه‌سازی فهرست
          </Button>
          {(busy || queue.isFetching) && <LinearProgress aria-label="دریافت کاتالوگ" />}
          {queue.isError ? (
            <Alert severity="error">{message(queue.error)}</Alert>
          ) : queue.data?.total === 0 ? (
            <Alert severity="info">مدخلی ثبت نشده است.</Alert>
          ) : (
            <Table size="small" aria-label="فهرست کاتالوگ">
              <TableHead>
                <TableRow>
                  <TableCell>عنوان</TableCell>
                  <TableCell>نوع مدخل</TableCell>
                  <TableCell>وضعیت</TableCell>
                  <TableCell>نسخه</TableCell>
                  <TableCell>عملیات</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(queue.data?.items ?? []).map((entry) => (
                  <TableRow key={entry.entry_id}>
                    <TableCell fontWeight="bold">{entry.label_fa}</TableCell>
                    <TableCell>{kinds[entry.kind] || entry.kind}</TableCell>
                    <TableCell>
                      {entry.status === "draft"
                        ? "پیش‌نویس"
                        : entry.status === "active"
                        ? "فعال با مرجع"
                        : "غیرفعال"}
                    </TableCell>
                    <TableCell>{entry.version}</TableCell>
                    <TableCell>
                      <Button
                        disabled={busy}
                        onClick={() => open(entry.entry_id)}
                        aria-label={`ویرایش ${entry.label_fa}`}
                      >
                        ویرایش و تاریخچه
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <Stack direction="row" spacing={2} sx={{ mt: 2 }} alignItems="center">
            <Button disabled={busy || page === 1} onClick={() => setPage(page - 1)}>
              قبلی
            </Button>
            <Typography>صفحه {page}</Typography>
            <Button
              disabled={busy || !queue.data || page * 50 >= queue.data.total}
              onClick={() => setPage(page + 1)}
            >
              بعدی
            </Button>
          </Stack>
        </Box>
        <Box component="form" onSubmit={submit} sx={{ flex: 1, minWidth: 0 }}>
          <Stack spacing={2}>
            <Typography variant="h6">
              {id ? `ویرایش نسخه ${draft.expected_version}` : "مدخل تخصص / صلاحیت جدید"}
            </Typography>
            <Button
              disabled={busy}
              variant="outlined"
              onClick={() => {
                setId(null);
                setDraft(empty());
                setHistory([]);
                setError(null);
                setUncertain(false);
                setSaved(false);
              }}
            >
              مدخل جدید
            </Button>
            {id && (
              <Button disabled={busy} onClick={() => open(id)}>
                دریافت مجدد نسخه سرور
              </Button>
            )}
            <TextField
              id="catalog-profession"
              label="رده حرفه‌ای نظام سلامت"
              select
              {...field("profession_code")}
              disabled={busy || uncertain}
            >
              {professionsList.map((p) => (
                <MenuItem key={p.code} value={p.code}>
                  {p.label} ({p.code})
                </MenuItem>
              ))}
            </TextField>
            <TextField
              id="catalog-kind"
              label="نوع مدخل"
              select
              {...field("kind")}
              disabled={!!id || busy || uncertain}
            >
              {Object.entries(kinds).map(([value, label]) => (
                <MenuItem key={value} value={value}>
                  {label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              id="catalog-key"
              label="کلید یکتا (Slug / Key)"
              required
              {...field("key")}
              disabled={!!id || busy || uncertain}
              inputProps={{ maxLength: 80, pattern: "[a-z][a-z0-9_]*" }}
              helperText="مثال: cardiology, endo_diabetes, wound_care"
            />
            <TextField
              id="catalog-label-fa"
              label="عنوان فارسی رسمی"
              required
              {...field("label_fa")}
              inputProps={{ maxLength: 160 }}
            />
            <TextField
              id="catalog-label-en"
              label="عنوان انگلیسی (English Title)"
              {...field("label_en")}
              inputProps={{ maxLength: 160 }}
            />
            {draft.kind === "subspecialty" && (
              <>
                {(queue.data?.items ?? []).some((i) => i.kind === "specialty") && (
                  <TextField
                    id="catalog-parent-quick-select"
                    label="انتخاب سریع تخصص والد"
                    select
                    value={draft.parent_id ?? ""}
                    onChange={(e) => {
                      setDraft((d) => ({ ...d, parent_id: e.target.value || null }));
                      setSaved(false);
                    }}
                    disabled={busy || uncertain}
                  >
                    <MenuItem value="">انتخاب دستی شناسه...</MenuItem>
                    {(queue.data?.items ?? [])
                      .filter((i) => i.kind === "specialty")
                      .map((sp) => (
                        <MenuItem key={sp.entry_id} value={sp.entry_id}>
                          {sp.label_fa} ({sp.status === "active" ? "فعال" : sp.status === "draft" ? "پیش‌نویس" : "غیرفعال"})
                        </MenuItem>
                      ))}
                  </TextField>
                )}
                <TextField
                  id="catalog-parent"
                  label="شناسه تخصص والد"
                  required
                  {...field("parent_id")}
                  helperText="شناسه تخصص والد هم‌نوع را انتخاب یا وارد کنید."
                />
              </>
            )}
            <FormControlLabel
              control={
                <Checkbox
                  checked={draft.evidence_required}
                  disabled={busy || uncertain}
                  onChange={(e) => setDraft((d) => ({ ...d, evidence_required: e.target.checked }))}
                />
              }
              label="ارائه مدرک / پروانه رسمی برای این تخصص الزامی است"
            />
            <TextField
              id="catalog-source"
              label="مرجع اعتبار بالینی (سازمان صادرکننده پروانه)"
              required
              multiline
              {...field("source_reference")}
              inputProps={{ minLength: 3, maxLength: 500 }}
              helperText="مثال: سازمان نظام پزشکی، وزارت بهداشت درمان و آموزش پزشکی"
            />
            <TextField id="catalog-state" label="وضعیت مدخل" select {...field("status")}>
              <MenuItem value="draft">پیش‌نویس</MenuItem>
              <MenuItem value="inactive">غیرفعال</MenuItem>
              <MenuItem value="active">فعال و دارای اعتبار بالینی</MenuItem>
            </TextField>
            <TextField
              id="catalog-reason"
              label="دلیل تغییر و ثبت در ممیزی (Audit Reason)"
              required
              multiline
              {...field("reason")}
              inputProps={{ minLength: 3, maxLength: 1000 }}
            />
            <Button
              type="submit"
              variant="contained"
              disabled={
                busy ||
                uncertain ||
                draft.reason.trim().length < 3 ||
                !draft.label_fa.trim() ||
                draft.source_reference.trim().length < 3
              }
            >
              ذخیره نسخه مستند
            </Button>
            {id && <Typography sx={{ overflowWrap: "anywhere" }}>{`شناسه مدخل: ${id}`}</Typography>}
            <Typography variant="h6">تاریخچه تغییرات مدخل</Typography>
            {!history.length ? (
              <Typography color="text.secondary">هنوز نسخه‌ای برای این مدخل ثبت نشده است.</Typography>
            ) : (
              history.map((revision) => (
                <Box key={revision.revision_id} sx={{ borderBottom: 1, borderColor: "divider", pb: 1 }}>
                  <Typography variant="subtitle2" fontWeight="bold">
                    {`نسخه ${revision.version} — ${revision.snapshot.label_fa}`}
                  </Typography>
                  <Typography variant="body2">{revision.reason}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {`مرجع: ${revision.snapshot.source_reference}`}
                  </Typography>
                  <Typography variant="caption" display="block" sx={{ overflowWrap: "anywhere" }}>
                    {`ثبت‌کننده: ${revision.changed_by}`}
                  </Typography>
                </Box>
              ))
            )}
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
}
