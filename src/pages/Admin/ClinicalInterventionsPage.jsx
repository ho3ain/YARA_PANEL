import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  LinearProgress,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { usePermission } from "../../auth/access";
import { listInterventions, upsertIntervention } from "../../api/serviceEcosystemApi";

const categories = {
  EVALUATION: "ارزیابی و اخذ شرح حال بالینی",
  PHARMACOTHERAPY: "دارودرمانی و مدیریت عوارض",
  NURSING: "مراقبت‌های پرستاری و التیام زخم",
  REHABILITATION: "توان‌بخشی، فیزیوتراپی و طب فیزیکی",
  NUTRITION: "تغذیه و رژیم‌درمانی بالینی",
  PSYCHOLOGY: "روان‌شناسی و روان‌درمانی شناختی",
  DIAGNOSTICS: "تشخیص، تفسیر آزمایش و نوار قلب",
  ENDOCRINOLOGY: "غدد، دیابت و تیتراسیون انسولین",
  SPEECH_PATHOLOGY: "گفتاردرمانی و اختلالات بلع",
  OCCUPATIONAL_THERAPY: "کاردرمانی و پردازش حسی",
  AESTHETICS: "پوست، مو و اقدامات زیبایی مجاز",
};

const professions = [
  { code: "PR-MED", label: "پزشکی و جراحی" },
  { code: "PR-DEN", label: "دندان‌پزشکی" },
  { code: "PR-PHA", label: "داروسازی بالینی" },
  { code: "PR-NUR", label: "پرستاری تخصصی" },
  { code: "PR-MID", label: "مامایی و سلامت باروری" },
  { code: "PR-PT", label: "فیزیوتراپی" },
  { code: "PR-OT", label: "کاردرمانی" },
  { code: "PR-SLP", label: "گفتاردرمانی" },
  { code: "PR-PSYCH", label: "روان‌شناسی بالینی" },
  { code: "PR-NUT", label: "تغذیه بالینی" },
  { code: "PR-MLT", label: "علوم آزمایشگاهی" },
  { code: "PR-MIT", label: "فناوری تصویربرداری" },
  { code: "PR-OPT", label: "بینایی‌سنجی" },
  { code: "PR-AUD", label: "شنوایی‌شناسی" },
  { code: "PR-PROSTH", label: "ارتز و پروتز" },
  { code: "PR-EMT", label: "فوریت‌های پزشکی و خدمات پیش‌بیمارستانی" },
];

export default function ClinicalInterventionsPage() {
  const allowed = usePermission("service.catalog.manage");
  const [openDialog, setOpenDialog] = useState(false);
  const [draft, setDraft] = useState({
    code: "",
    name_fa: "",
    name_en: "",
    category: "EVALUATION",
    description: "",
    clinical_guideline_ref: "",
    authorized_profession_codes: ["PR-MED"],
    required_qualifications: [],
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);

  const query = useQuery({
    queryKey: ["clinical-interventions"],
    queryFn: listInterventions,
    enabled: allowed,
  });

  const handleEdit = (inv) => {
    setDraft({
      code: inv.code,
      name_fa: inv.name_fa,
      name_en: inv.name_en,
      category: inv.category,
      description: inv.description || "",
      clinical_guideline_ref: inv.clinical_guideline_ref || "",
      authorized_profession_codes: inv.authorized_profession_codes || [],
      required_qualifications: inv.required_qualifications || [],
    });
    setOpenDialog(true);
    setSaved(false);
    setError(null);
  };

  const handleNew = () => {
    setDraft({
      code: "INT-",
      name_fa: "",
      name_en: "",
      category: "EVALUATION",
      description: "",
      clinical_guideline_ref: "",
      authorized_profession_codes: ["PR-MED"],
      required_qualifications: [],
    });
    setOpenDialog(true);
    setSaved(false);
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await upsertIntervention(draft);
      setSaved(true);
      setOpenDialog(false);
      await query.refetch();
    } catch (err) {
      setError(err?.message || "خطا در ذخیره اقدام بالینی");
    } finally {
      setBusy(false);
    }
  };

  if (!allowed) return <Alert severity="error">مجوز مدیریت کاتالوگ خدمات را ندارید.</Alert>;

  return (
    <Box dir="rtl" sx={{ p: { xs: 1, md: 3 } }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography component="h1" variant="h5">
          کاتالوگ اقدامات و پروسیجرهای بالینی (Clinical Interventions)
        </Typography>
        <Button variant="contained" onClick={handleNew}>
          اقدام بالینی جدید
        </Button>
      </Stack>

      <Alert severity="info" sx={{ mb: 2 }}>
        اقدامات بالینی واحدهای تخصصی مراقبت هستند که رده‌های حرفه‌ای مجاز، گایدلاین‌های بالینی مرجع و مدارک موردنیاز برای آن‌ها به صورت استاندارد تعریف می‌شوند.
      </Alert>

      {query.isLoading && <LinearProgress />}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {saved && <Alert severity="success" sx={{ mb: 2 }}>اقدام بالینی با موفقیت ثبت شد.</Alert>}

      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>کد یکتا</TableCell>
            <TableCell>عنوان فارسی</TableCell>
            <TableCell>دسته‌بندی</TableCell>
            <TableCell>حرفه‌های مجاز</TableCell>
            <TableCell>گایدلاین مرجع</TableCell>
            <TableCell>عملیات</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {(query.data ?? []).map((inv) => (
            <TableRow key={inv.code}>
              <TableCell fontWeight="bold">{inv.code}</TableCell>
              <TableCell>{inv.name_fa}</TableCell>
              <TableCell>{categories[inv.category] || inv.category}</TableCell>
              <TableCell>
                {(inv.authorized_profession_codes || []).map((p) => (
                  <Chip key={p} label={p} size="small" sx={{ mr: 0.5 }} />
                ))}
              </TableCell>
              <TableCell>{inv.clinical_guideline_ref || "—"}</TableCell>
              <TableCell>
                <Button size="small" onClick={() => handleEdit(inv)}>
                  ویرایش
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="md" fullWidth dir="rtl">
        <DialogTitle>
          {draft.code && draft.code !== "INT-" ? `ویرایش اقدام ${draft.code}` : "تعریف اقدام بالینی جدید"}
        </DialogTitle>
        <Box component="form" onSubmit={handleSubmit}>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                label="کد یکتای اقدام (Intervention Code)"
                value={draft.code}
                onChange={(e) => setDraft({ ...draft, code: e.target.value })}
                required
                helperText="مثال: INT-WOUND-DEBRIDE, INT-CBT-SESSION"
              />
              <TextField
                label="عنوان رسمی فارسی"
                value={draft.name_fa}
                onChange={(e) => setDraft({ ...draft, name_fa: e.target.value })}
                required
              />
              <TextField
                label="عنوان انگلیسی (English Name)"
                value={draft.name_en}
                onChange={(e) => setDraft({ ...draft, name_en: e.target.value })}
                required
              />
              <TextField
                label="دسته بالینی"
                select
                value={draft.category}
                onChange={(e) => setDraft({ ...draft, category: e.target.value })}
              >
                {Object.entries(categories).map(([k, v]) => (
                  <MenuItem key={k} value={k}>
                    {v} ({k})
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="حرفه‌های بهداشتی-درمانی مجاز"
                select
                SelectProps={{ multiple: true }}
                value={draft.authorized_profession_codes}
                onChange={(e) =>
                  setDraft({ ...draft, authorized_profession_codes: e.target.value })
                }
              >
                {professions.map((p) => (
                  <MenuItem key={p.code} value={p.code}>
                    {p.label} ({p.code})
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="گایدلاین بالینی یا رفرنس مرجع"
                value={draft.clinical_guideline_ref}
                onChange={(e) => setDraft({ ...draft, clinical_guideline_ref: e.target.value })}
                helperText="مثال: AHA ECG Guidelines 2024, WHO Clinical Management"
              />
              <TextField
                label="توضیحات و پروتکل اقدام"
                multiline
                rows={3}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenDialog(false)}>انصراف</Button>
            <Button type="submit" variant="contained" disabled={busy}>
              ذخیره اقدام
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}
