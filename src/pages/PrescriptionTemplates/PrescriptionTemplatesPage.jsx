import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Collapse,
  Divider,
  FormControlLabel,
  IconButton,
  Link,
  Paper,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import ArchiveIcon from "@mui/icons-material/Archive";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import EditIcon from "@mui/icons-material/Edit";
import AddIcon from "@mui/icons-material/Add";
import { Link as RouterLink } from "react-router-dom";

import {
  useArchivePrescriptionTemplate,
  useDuplicatePrescriptionTemplate,
  usePrescriptionTemplates,
  useSetPrescriptionTemplateFavorite,
  useUpdatePrescriptionTemplate,
} from "../../api/hooks";

/**
 * مدیریت قالب‌های نسخه — QUICK PRESCRIPTION (§25, §27).
 *
 * قالب‌ها متعلق به خود داروسازند و هرگز هویت بیمار ندارند؛ آرشیو جای حذف را
 * می‌گیرد تا تاریخچهٔ استفاده از بین نرود. هیچ عملیاتی در این صفحه یک نسخهٔ
 * ثبت‌شده را تغییر نمی‌دهد: «تکثیر» یک قالب جدید می‌سازد و «آرشیو» فقط همان
 * قالب را از فهرست «شروع با» خارج می‌کند.
 */

const faNum = (n) => Number(n ?? 0).toLocaleString("fa-IR");

const faDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("fa-IR");
};

const ERROR_COPY = {
  PRESCRIPTION_TEMPLATE_NOT_FOUND: "این قالب پیدا نشد یا به شما تعلق ندارد.",
  PRESCRIPTION_TEMPLATE_NAME_TAKEN: "قالبی با این نام دارید؛ نام دیگری انتخاب کنید.",
  PRESCRIPTION_TEMPLATE_NAME_BLANK: "نام قالب نمی‌تواند خالی باشد.",
  PRESCRIPTION_TEMPLATE_NAME_TOO_LONG: "نام قالب بیش از حد طولانی است.",
  PRESCRIPTION_TEMPLATE_DUPLICATE_MEDICATION: "یک دارو در قالب تکرار شده است.",
  PRESCRIPTION_TEMPLATE_ARCHIVED: "این قالب آرشیو شده و قابل استفاده نیست.",
};

const errorText = (error, fallback) =>
  ERROR_COPY[error?.code] ?? (error?.status === 403 ? "اجازهٔ این عمل را ندارید." : fallback);

function TemplateCard({ template, onNotify }) {
  const [expanded, setExpanded] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(template.name);
  const [cardError, setCardError] = useState(null);

  const updateMutation = useUpdatePrescriptionTemplate();
  const duplicateMutation = useDuplicatePrescriptionTemplate();
  const archiveMutation = useArchivePrescriptionTemplate();
  const favoriteMutation = useSetPrescriptionTemplateFavorite();

  useEffect(() => setName(template.name), [template.name]);

  const busy =
    updateMutation.isPending ||
    duplicateMutation.isPending ||
    archiveMutation.isPending ||
    favoriteMutation.isPending;

  const lines = Array.isArray(template.items) ? template.items : [];

  const submitRename = async (event) => {
    event.preventDefault();
    setCardError(null);
    const trimmed = name.trim();
    if (!trimmed) {
      setCardError("نام قالب نمی‌تواند خالی باشد.");
      return;
    }
    try {
      await updateMutation.mutateAsync({
        templateId: template.template_id,
        data: { name: trimmed },
      });
      setRenaming(false);
      onNotify(`نام قالب به «${trimmed}» تغییر کرد.`);
    } catch (error) {
      setCardError(errorText(error, "تغییر نام قالب ناموفق بود."));
    }
  };

  const duplicate = async () => {
    setCardError(null);
    try {
      const res = await duplicateMutation.mutateAsync({
        templateId: template.template_id,
        data: {},
      });
      onNotify(`کپی «${res?.data?.name ?? template.name}» ساخته شد.`);
    } catch (error) {
      setCardError(errorText(error, "تکثیر قالب ناموفق بود."));
    }
  };

  const archive = async () => {
    setCardError(null);
    try {
      await archiveMutation.mutateAsync(template.template_id);
      onNotify(`قالب «${template.name}» آرشیو شد و از فهرست «شروع با» خارج شد.`);
    } catch (error) {
      setCardError(errorText(error, "آرشیو کردن قالب ناموفق بود."));
    }
  };

  const toggleFavorite = async () => {
    setCardError(null);
    try {
      await favoriteMutation.mutateAsync({
        templateId: template.template_id,
        isFavorite: !template.is_favorite,
      });
      onNotify(
        template.is_favorite
          ? `پین قالب «${template.name}» برداشته شد.`
          : `قالب «${template.name}» پین شد.`,
      );
    } catch (error) {
      setCardError(errorText(error, "تغییر وضعیت پین ناموفق بود."));
    }
  };

  return (
    <Paper
      variant="outlined"
      sx={{ p: 2, borderRadius: 3, opacity: template.archived_at ? 0.75 : 1 }}
      data-testid={`template-card-${template.template_id}`}
    >
      <Stack spacing={1}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Box sx={{ flex: 1, minWidth: 0 }}>
            {renaming ? (
              <Box component="form" onSubmit={submitRename}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <TextField
                    size="small"
                    autoFocus
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    inputProps={{ maxLength: 120, "aria-label": "نام جدید قالب" }}
                    sx={{ flex: 1 }}
                  />
                  <IconButton
                    type="submit"
                    size="small"
                    aria-label="ذخیرهٔ نام قالب"
                    disabled={busy}
                    data-testid={`rename-save-${template.template_id}`}
                  >
                    <CheckIcon fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    aria-label="انصراف از تغییر نام"
                    disabled={busy}
                    onClick={() => {
                      setRenaming(false);
                      setName(template.name);
                      setCardError(null);
                    }}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </Stack>
              </Box>
            ) : (
              <Stack direction="row" spacing={1} alignItems="center">
                <Typography variant="subtitle1" fontWeight={700} noWrap>
                  {template.name}
                </Typography>
                {template.is_favorite && (
                  <Chip size="small" color="warning" variant="outlined" label="پین‌شده" />
                )}
                {template.archived_at && (
                  <Chip size="small" label="آرشیو‌شده" data-testid={`archived-chip-${template.template_id}`} />
                )}
              </Stack>
            )}

            <Typography variant="caption" color="text.secondary">
              {faNum(lines.length)} دارو
              {Number(template.use_count) > 0 ? ` · ${faNum(template.use_count)} بار استفاده` : ""}
              {template.last_used_at ? ` · آخرین استفاده: ${faDate(template.last_used_at)}` : ""}
              {template.created_at ? ` · ساخته‌شده: ${faDate(template.created_at)}` : ""}
            </Typography>
          </Box>

          {!renaming && (
            <Stack direction="row" spacing={0.5}>
              <Tooltip title={template.is_favorite ? "برداشتن پین" : "پین کردن"}>
                <IconButton
                  size="small"
                  onClick={toggleFavorite}
                  disabled={busy}
                  aria-pressed={Boolean(template.is_favorite)}
                  aria-label={
                    template.is_favorite
                      ? `برداشتن پین قالب ${template.name}`
                      : `پین کردن قالب ${template.name}`
                  }
                  data-testid={`favorite-${template.template_id}`}
                >
                  {template.is_favorite ? (
                    <StarIcon fontSize="small" color="warning" />
                  ) : (
                    <StarBorderIcon fontSize="small" />
                  )}
                </IconButton>
              </Tooltip>

              <Tooltip title="تغییر نام">
                <span>
                  <IconButton
                    size="small"
                    onClick={() => setRenaming(true)}
                    disabled={busy || Boolean(template.archived_at)}
                    aria-label={`تغییر نام قالب ${template.name}`}
                    data-testid={`rename-${template.template_id}`}
                  >
                    <EditIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>

              <Tooltip title="تکثیر (ساخت قالب جدید)">
                <span>
                  <IconButton
                    size="small"
                    onClick={duplicate}
                    disabled={busy || Boolean(template.archived_at)}
                    aria-label={`تکثیر قالب ${template.name}`}
                    data-testid={`duplicate-${template.template_id}`}
                  >
                    <ContentCopyIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>

              <Tooltip title="آرشیو (حذف از فهرست شروع، بدون ازبین‌رفتن تاریخچه)">
                <span>
                  <IconButton
                    size="small"
                    onClick={archive}
                    disabled={busy || Boolean(template.archived_at)}
                    aria-label={`آرشیو قالب ${template.name}`}
                    data-testid={`archive-${template.template_id}`}
                  >
                    <ArchiveIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>

              <IconButton
                size="small"
                onClick={() => setExpanded((prev) => !prev)}
                aria-expanded={expanded}
                aria-label={expanded ? "بستن پیش‌نمایش" : "پیش‌نمایش"}
                data-testid={`preview-${template.template_id}`}
              >
                {expanded ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
              </IconButton>
            </Stack>
          )}
        </Stack>

        {cardError && (
          <Alert severity="error" onClose={() => setCardError(null)}>
            {cardError}
          </Alert>
        )}

        <Collapse in={expanded}>
          <Divider sx={{ my: 1 }} />
          {lines.length === 0 ? (
            <Typography variant="caption" color="text.secondary">
              این قالب دارویی ندارد.
            </Typography>
          ) : (
            <Stack spacing={0.5} data-testid={`template-lines-${template.template_id}`}>
              {lines.map((line, index) => (
                <Typography key={index} variant="body2">
                  • {line.medication_name ?? line.custom_name ?? "دارو"}
                  {line.dosage ? ` — دوز: ${line.dosage}` : ""}
                  {line.quantity ? ` — مقدار: ${faNum(line.quantity)}` : ""}
                  {line.duration ? ` — مدت: ${line.duration}` : ""}
                  {line.instructions ? ` — ${line.instructions}` : ""}
                </Typography>
              ))}
            </Stack>
          )}
        </Collapse>
      </Stack>
    </Paper>
  );
}

export default function PrescriptionTemplatesPage() {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [notice, setNotice] = useState(null);
  const [listError, setListError] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const templates = usePrescriptionTemplates({
    search: debounced,
    includeArchived,
    limit: 100,
  });

  const rows = useMemo(
    () => (Array.isArray(templates.data) ? templates.data : []),
    [templates.data],
  );

  useEffect(() => {
    if (templates.isError) {
      setListError("دریافت قالب‌ها ناموفق بود.");
    } else {
      setListError(null);
    }
  }, [templates.isError]);

  return (
    <Box className="p-6 min-h-screen">
      <Paper elevation={0} sx={{ border: 1, borderColor: "divider" }} className="p-6 max-w-4xl mx-auto">
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1}
          alignItems={{ sm: "flex-end" }}
          sx={{ mb: 2 }}
        >
          <Box sx={{ flex: 1 }}>
            <Typography variant="h5" fontWeight={700} gutterBottom>
              قالب‌های نسخه
            </Typography>
            <Typography variant="body2" color="text.secondary">
              قالب‌ها فقط داروها و مقادیرشان را نگه می‌دارند — بدون نام بیمار و
              بدون اطلاعات بالینی. استفاده از قالب، خطوط را در یک پیش‌نویس جدید
              کپی می‌کند و هرگز نسخهٔ ثبت‌شده را تغییر نمی‌دهد.
            </Typography>
          </Box>
          <Button
            component={RouterLink}
            to="/pharmacy/prescriptions/create"
            variant="contained"
            startIcon={<AddIcon />}
            sx={{ textTransform: "none", whiteSpace: "nowrap" }}
          >
            ثبت نسخه
          </Button>
        </Stack>

        {/* live region for the page's own confirmations */}
        <Box
          role="status"
          aria-live="polite"
          data-testid="templates-status"
          sx={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}
        >
          {notice}
        </Box>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          alignItems={{ sm: "center" }}
          sx={{ mb: 3 }}
        >
          <TextField
            size="small"
            label="جست‌وجوی قالب"
            placeholder="نام قالب…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            inputProps={{ "aria-label": "جست‌وجوی قالب", maxLength: 120 }}
            sx={{ flex: 1, minWidth: 220 }}
          />
          <FormControlLabel
            control={
              <Switch
                checked={includeArchived}
                onChange={(event) => setIncludeArchived(event.target.checked)}
                inputProps={{ "aria-label": "نمایش قالب‌های آرشیو‌شده" }}
              />
            }
            label="نمایش آرشیو‌شده‌ها"
          />
          <Link
            component={RouterLink}
            to="/pharmacy/prescriptions/create"
            underline="hover"
            sx={{ whiteSpace: "nowrap" }}
          >
            استفاده در ثبت نسخه
          </Link>
        </Stack>

        {listError && (
          <Alert
            severity="error"
            sx={{ mb: 2 }}
            action={
              <Button color="inherit" size="small" onClick={() => templates.refetch()}>
                تلاش مجدد
              </Button>
            }
          >
            {listError}
          </Alert>
        )}

        {templates.isPending && (
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
            <CircularProgress size={18} aria-label="در حال دریافت قالب‌ها" />
            <Typography variant="body2" color="text.secondary">
              در حال دریافت قالب‌ها…
            </Typography>
          </Stack>
        )}

        {!templates.isPending && !listError && rows.length === 0 && (
          <Alert severity="info" data-testid="templates-empty">
            {debounced
              ? "قالبی با این نام پیدا نشد."
              : includeArchived
                ? "هیچ قالبی (فعال یا آرشیو‌شده) ندارید."
                : "هنوز قالبی ندارید. در صفحهٔ ثبت نسخه، بعد از چیدن داروها گزینهٔ «ذخیرهٔ خطوط به‌عنوان قالب» را بزنید."}
          </Alert>
        )}

        <Stack spacing={2} data-testid="template-cards">
          {rows.map((template) => (
            <TemplateCard key={template.template_id} template={template} onNotify={setNotice} />
          ))}
        </Stack>

        {rows.length > 0 && (
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 3 }}>
            آرشیو‌کردن، قالب را از فهرست «شروع با» خارج می‌کند ولی تاریخچهٔ
            استفاده از بین نمی‌رود.
          </Typography>
        )}
      </Paper>
    </Box>
  );
}
