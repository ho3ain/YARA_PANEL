import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useAuth } from "../../context/AuthContext";
import {
  getMyPublicProfessional,
  removeProfessionalImage,
  saveMyPublicProfessional,
  uploadProfessionalImage,
} from "../../api/professionalPublicApi";

const blankEntry = () => ({
  title: "",
  organization: "",
  period: "",
  description: "",
});
const splitTags = (value) => [
  ...new Set(
    value
      .split(/[,،\n]/)
      .map((tag) => tag.trim())
      .filter(Boolean),
  ),
];
const SECTIONS = [
  ["experience", "سوابق حرفه‌ای"],
  ["education", "تحصیلات"],
  ["awards", "افتخارات و عضویت‌ها"],
];
const editableDraft = (data) => ({
  revision: data.revision,
  published: data.published,
  headline: data.headline,
  about: data.about,
  city: data.city,
  practice_address: data.practice_address,
  specialties: data.specialties,
  skills: data.skills,
  languages: data.languages,
  experience: data.experience,
  education: data.education,
  awards: data.awards,
});

function ResumeFields({ label, entries, onChange, disabled }) {
  return (
    <Stack spacing={2} component="section" aria-label={label}>
      <Typography variant="h6">{label}</Typography>
      {entries.map((entry, index) => (
        <Paper variant="outlined" sx={{ p: 2 }} key={index}>
          <Stack spacing={1.5}>
            {[
              ["title", "عنوان"],
              ["organization", "سازمان / مؤسسه"],
              ["period", "دوره / سال"],
              ["description", "توضیحات"],
            ].map(([field, title]) => (
              <TextField
                key={field}
                label={`${title} ${label} ${index + 1}`}
                value={entry[field]}
                disabled={disabled}
                required={field === "title"}
                multiline={field === "description"}
                inputProps={{
                  maxLength:
                    field === "description"
                      ? 1000
                      : field === "period"
                        ? 80
                        : 160,
                }}
                onChange={(event) =>
                  onChange(
                    entries.map((item, n) =>
                      n === index
                        ? { ...item, [field]: event.target.value }
                        : item,
                    ),
                  )
                }
              />
            ))}
            <Button
              color="error"
              size="small"
              disabled={disabled}
              onClick={() => onChange(entries.filter((_, n) => n !== index))}
            >
              حذف {label} {index + 1}
            </Button>
          </Stack>
        </Paper>
      ))}
      <Button
        variant="outlined"
        disabled={disabled || entries.length >= 15}
        onClick={() => onChange([...entries, blankEntry()])}
      >
        افزودن {label}
      </Button>
    </Stack>
  );
}

function Preview({ data, images, identity }) {
  return (
    <Stack spacing={2}>
      <Paper variant="outlined" sx={{ overflow: "hidden" }}>
        <Box sx={{ aspectRatio: "3 / 1", bgcolor: "action.selected" }}>
          {images.banner && (
            <Box
              component="img"
              alt="بنر پروفایل"
              src={images.banner}
              sx={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          )}
        </Box>
        <Stack spacing={1.5} sx={{ p: 3, pt: 0 }}>
          <Avatar
            src={images.avatar}
            sx={{
              width: 88,
              height: 88,
              mt: -5,
              border: "4px solid",
              borderColor: "background.paper",
            }}
          >
            {identity.display_name?.charAt(0)}
          </Avatar>
          <Typography variant="h5">{identity.display_name}</Typography>
          <Typography>
            {data.headline || (identity.role === "doctor" ? "پزشک" : "داروساز")}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            شمارهٔ پروانه: {identity.license_number}
          </Typography>
          <Typography variant="body2">{data.city}</Typography>
        </Stack>
      </Paper>
      {data.about && (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="h6">دربارهٔ من</Typography>
          <Typography sx={{ whiteSpace: "pre-wrap" }}>{data.about}</Typography>
        </Paper>
      )}
      {data.specialties.length > 0 && (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="h6">حوزه‌های فعالیت</Typography>
          <Typography>{data.specialties.join("، ")}</Typography>
        </Paper>
      )}
      {SECTIONS.filter(([key]) => data[key].length > 0).map(([key, label]) => (
        <Paper variant="outlined" sx={{ p: 2 }} key={key}>
          <Typography variant="h6">{label}</Typography>
          {data[key].map((entry, i) => (
            <Box key={i} sx={{ mt: 2 }}>
              <Typography fontWeight={600}>{entry.title}</Typography>
              <Typography>
                {[entry.organization, entry.period].filter(Boolean).join(" · ")}
              </Typography>
              <Typography sx={{ whiteSpace: "pre-wrap" }}>
                {entry.description}
              </Typography>
            </Box>
          ))}
        </Paper>
      ))}
      {data.skills.length > 0 && (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="h6">مهارت‌ها</Typography>
          <Typography>{data.skills.join("، ")}</Typography>
        </Paper>
      )}
      {data.languages.length > 0 && (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="h6">زبان‌ها</Typography>
          <Typography>{data.languages.join("، ")}</Typography>
        </Paper>
      )}
      <Typography variant="caption">
        این بخش‌ها معرفی صاحب حساب هستند؛ تأیید هویت به معنی تأیید تمام ادعاهای
        رزومه نیست.
      </Typography>
    </Stack>
  );
}

export function PublicProfessionalForm({ initial, queryKey }) {
  const cache = useQueryClient();
  const [draft, setDraft] = useState(() => editableDraft(initial));
  const [tagText, setTagText] = useState(() => ({
    specialties: (initial.specialties ?? []).join("، "),
    skills: (initial.skills ?? []).join("، "),
    languages: (initial.languages ?? []).join("، "),
  }));
  const [images, setImages] = useState(initial.previews ?? {});
  const [identity, setIdentity] = useState(initial);

  useEffect(() => {
    if (initial) {
      setIdentity(initial);
      setImages(initial.previews ?? {});
      setDraft((old) => ({
        ...old,
        revision: initial.revision,
      }));
    }
  }, [initial]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [preview, setPreview] = useState(false);
  const [needsReload, setNeedsReload] = useState(false);
  const change = (key, value) => {
    setDraft((old) => ({ ...old, [key]: value }));
    setNotice(null);
  };
  const acceptServer = (data, preserveEdits = false) => {
    setIdentity(data);
    setImages(data.previews ?? {});
    if (!preserveEdits)
      setTagText({
        specialties: (data.specialties ?? []).join("، "),
        skills: (data.skills ?? []).join("، "),
        languages: (data.languages ?? []).join("، "),
      });
    setDraft((old) =>
      preserveEdits ? { ...old, revision: data.revision } : editableDraft(data),
    );
    setNeedsReload(false);
    cache.setQueryData(queryKey, data);
  };
  const failure = (err) => {
    if (err?.status === 409 || err?.code === "PROFILE_CHANGED_RELOAD") {
      setNeedsReload(true);
      setError(
        "پروفایل در جای دیگری تغییر کرده است. برای جلوگیری از بازنویسی، نسخهٔ جدید را دریافت کنید.",
      );
    } else if (err?.status === 403)
      setError("انتشار عمومی به تأیید هویت حرفه‌ای نیاز دارد.");
    else if (err?.status === 413)
      setError("حجم تصویر نباید بیشتر از ۳ مگابایت باشد.");
    else
      setError(
        err?.message ||
          "ذخیره انجام نشد. نوع و حجم تصویر و اطلاعات فرم را بررسی و دوباره تلاش کنید.",
      );
  };
  const save = async (event) => {
    event.preventDefault();
    if (busy) return;

    const specialties = splitTags(tagText.specialties);
    const skills = splitTags(tagText.skills);
    const languages = splitTags(tagText.languages);

    if (
      SECTIONS.some(([key]) => draft[key].some((entry) => !entry.title.trim()))
    ) {
      setError(
        "عنوان هر سابقه، تحصیل یا افتخار را وارد کنید یا ردیف خالی را حذف کنید.",
      );
      return;
    }
    if (
      specialties.length > 12 ||
      languages.length > 12 ||
      skills.length > 20 ||
      [...specialties, ...skills, ...languages].some(
        (tag) => tag.length > 80,
      )
    ) {
      setError(
        "حداکثر ۱۲ حوزه و زبان، ۲۰ مهارت و برای هر مورد حداکثر ۸۰ نویسه وارد کنید.",
      );
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const payload = {
        ...draft,
        specialties,
        skills,
        languages,
      };
      const result = await saveMyPublicProfessional(payload);
      acceptServer(result);
      setNeedsReload(false);
      setNotice("اطلاعات پروفایل عمومی ذخیره شد.");
    } catch (err) {
      failure(err);
    } finally {
      setBusy(false);
    }
  };
  const imageAction = async (slot, file, remove = false) => {
    if (busy) return;
    if (
      !remove &&
      (!file ||
        file.size > 3 * 1024 * 1024 ||
        !["image/jpeg", "image/png", "image/webp"].includes(file.type))
    ) {
      setError(
        "یک تصویر JPG، PNG یا WebP با حجم حداکثر ۳ مگابایت انتخاب کنید.",
      );
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const data = await (remove
        ? removeProfessionalImage(slot, draft.revision)
        : uploadProfessionalImage(slot, file, draft.revision));
      if (data.revision !== draft.revision + 1) {
        failure({ status: 409 });
        return;
      }
      acceptServer(data, true);
      setNotice(
        "تصویر ذخیره شد. تغییرات متنی فرم تا زدن دکمهٔ ذخیره ثبت نمی‌شوند.",
      );
    } catch (err) {
      failure(err);
    } finally {
      setBusy(false);
    }
  };
  const reload = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const fresh = await getMyPublicProfessional();
      acceptServer(fresh);
      setNeedsReload(false);
      setError(null);
    } catch (err) {
      failure(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Paper
      variant="outlined"
      sx={{ p: { xs: 2, sm: 3 }, mt: 3 }}
      data-testid="public-professional-editor"
    >
      <form onSubmit={save} aria-busy={busy}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h5" component="h2">
              پروفایل عمومی متخصص
            </Typography>
            <Typography color="text.secondary" variant="body2">
              اطلاعات این بخش با انتخاب شما برای عموم، حتی بدون ورود، قابل
              مشاهده است. تلفن ورود، ایمیل و مدارک خصوصی منتشر نمی‌شوند.
            </Typography>
          </Box>
          {error && (
            <Alert
              severity="error"
              action={
                needsReload ? (
                  <Button color="inherit" onClick={reload} disabled={busy}>
                    دریافت نسخهٔ جدید
                  </Button>
                ) : undefined
              }
            >
              {error}
            </Alert>
          )}
          {notice && (
            <Alert severity="success" role="status">
              {notice}
            </Alert>
          )}
          {!identity.can_publish && (
            <Alert severity="info">
              پیش‌نویس را می‌توانید تکمیل کنید؛ انتشار و نمایش در فهرست پس از
              تأیید هویت حرفه‌ای توسط یارا امکان‌پذیر است.
            </Alert>
          )}
          <Box
            sx={{
              bgcolor: "action.hover",
              borderRadius: 2,
              overflow: "hidden",
            }}
          >
            <Box sx={{ aspectRatio: "3 / 1", bgcolor: "action.selected" }}>
              {images.banner && (
                <Box
                  component="img"
                  src={images.banner}
                  alt="بنر فعلی"
                  sx={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              )}
            </Box>
            <Avatar
              src={images.avatar}
              sx={{
                width: 88,
                height: 88,
                mt: -5,
                mx: 3,
                border: "4px solid",
                borderColor: "background.paper",
              }}
            >
              {identity.display_name?.charAt(0)}
            </Avatar>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              gap={1}
              sx={{ p: 2 }}
            >
              {["avatar", "banner"].map((slot) => (
                <Box key={slot}>
                  <Button
                    component="label"
                    variant="outlined"
                    disabled={busy || needsReload}
                  >
                    {slot === "avatar" ? "انتخاب عکس پروفایل" : "انتخاب بنر"}
                    <input
                      type="file"
                      hidden
                      aria-label={
                        slot === "avatar" ? "فایل عکس پروفایل" : "فایل بنر"
                      }
                      accept="image/jpeg,image/png,image/webp"
                      disabled={busy || needsReload}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void imageAction(slot, file);
                        event.target.value = "";
                      }}
                    />
                  </Button>
                  <Button
                    color="error"
                    disabled={busy || needsReload || !images[slot]}
                    onClick={() => imageAction(slot, null, true)}
                  >
                    {slot === "avatar" ? "حذف عکس" : "حذف بنر"}
                  </Button>
                </Box>
              ))}
            </Stack>
          </Box>
          <Typography variant="caption">
            تصاویر بلافاصله ذخیره می‌شوند. حداکثر ۳ مگابایت؛ برش خودکار مرکزی:
            عکس مربع و بنر با نسبت ۳ به ۱. اطلاعات مکانی و متادیتای فایل حذف
            می‌شوند.
          </Typography>
          <TextField
            label="عنوان حرفه‌ای عمومی"
            value={draft.headline}
            disabled={busy}
            inputProps={{ maxLength: 160 }}
            onChange={(e) => change("headline", e.target.value)}
          />
          <TextField
            label="دربارهٔ من"
            value={draft.about}
            multiline
            minRows={4}
            disabled={busy}
            inputProps={{ maxLength: 3000 }}
            onChange={(e) => change("about", e.target.value)}
          />
          <TextField
            label="شهر فعالیت"
            value={draft.city}
            disabled={busy}
            inputProps={{ maxLength: 100 }}
            onChange={(e) => change("city", e.target.value)}
          />
          <TextField
            label="نشانی حرفه‌ای قابل انتشار"
            value={draft.practice_address}
            disabled={busy}
            helperText="فقط آدرس محل کار عمومی را وارد کنید، نه نشانی منزل."
            inputProps={{ maxLength: 500 }}
            onChange={(e) => change("practice_address", e.target.value)}
          />
          <TextField
            label="حوزه‌های فعالیت"
            value={tagText.specialties}
            disabled={busy}
            helperText="با ویرگول جدا کنید؛ حداکثر ۱۲ مورد. این موارد اظهارشده‌اند و معادل تخصص تأییدشده نیستند."
            onChange={(e) => {
              setTagText((old) => ({ ...old, specialties: e.target.value }));
              change("specialties", splitTags(e.target.value));
            }}
          />
          {SECTIONS.map(([key, label]) => (
            <Box key={key}>
              <Divider sx={{ mb: 3 }} />
              <ResumeFields
                section={key}
                label={label}
                entries={draft[key]}
                disabled={busy}
                onChange={(entries) => change(key, entries)}
              />
            </Box>
          ))}
          <TextField
            label="مهارت‌ها"
            value={tagText.skills}
            disabled={busy}
            helperText="با ویرگول جدا کنید؛ حداکثر ۲۰ مورد."
            onChange={(e) => {
              setTagText((old) => ({ ...old, skills: e.target.value }));
              change("skills", splitTags(e.target.value));
            }}
          />
          <TextField
            label="زبان‌ها"
            value={tagText.languages}
            disabled={busy}
            helperText="با ویرگول جدا کنید؛ حداکثر ۱۲ مورد."
            onChange={(e) => {
              setTagText((old) => ({ ...old, languages: e.target.value }));
              change("languages", splitTags(e.target.value));
            }}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={draft.published}
                disabled={busy || (!identity.can_publish && !draft.published)}
                onChange={(e) => change("published", e.target.checked)}
              />
            }
            label="پروفایل من به‌صورت عمومی منتشر شود و در فهرست متخصصان قرار بگیرد"
          />
          <Stack direction={{ xs: "column", sm: "row" }} gap={1}>
            <Button
              type="submit"
              variant="contained"
              disabled={busy || needsReload}
            >
              {busy ? "در حال ذخیره…" : "ذخیرهٔ پروفایل عمومی"}
            </Button>
            <Button variant="outlined" onClick={() => setPreview(true)}>
              پیش‌نمایش پروفایل
            </Button>
          </Stack>
        </Stack>
      </form>
      <Dialog
        open={preview}
        onClose={() => setPreview(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>پیش‌نمایش پروفایل — شامل تغییرات ذخیره‌نشده</DialogTitle>
        <DialogContent>
          <Preview data={draft} images={images} identity={identity} />
          <Button onClick={() => setPreview(false)} sx={{ mt: 2 }}>
            بستن پیش‌نمایش
          </Button>
        </DialogContent>
      </Dialog>
    </Paper>
  );
}

export default function ProfessionalPublicEditor() {
  const { user } = useAuth();
  const key = ["public-professional", "me", user?.user_id];
  const query = useQuery({
    queryKey: key,
    queryFn: getMyPublicProfessional,
    retry: false,
    enabled: !!user?.user_id,
    refetchOnWindowFocus: false,
  });
  if (query.isPending)
    return (
      <Box sx={{ p: 3 }}>
        <CircularProgress size={24} aria-label="دریافت پروفایل عمومی" />
      </Box>
    );
  if (query.isError)
    return (
      <Alert
        severity="info"
        sx={{ mt: 3 }}
        action={
          <Button color="inherit" onClick={() => query.refetch()}>
            تلاش مجدد
          </Button>
        }
      >
        {query.error?.status === 404
          ? "ابتدا نام و شمارهٔ پروانهٔ حرفه‌ای خود را در بخش هویت تکمیل کنید."
          : "دریافت پروفایل عمومی ممکن نشد؛ پس از فعال‌شدن API و migration دوباره تلاش کنید."}
      </Alert>
    );
  return (
    <PublicProfessionalForm
      initial={query.data}
      queryKey={key}
      key={user.user_id}
    />
  );
}
