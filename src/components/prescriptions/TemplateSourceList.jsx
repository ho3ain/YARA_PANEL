import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Collapse,
  Divider,
  IconButton,
  Link,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import { Link as RouterLink } from "react-router-dom";

import {
  useMarkPrescriptionTemplateUsed,
  usePrescriptionTemplates,
  useSetPrescriptionTemplateFavorite,
} from "../../api/hooks";
import { rowToLines, templateItemToLine } from "../../utils/prescriptionSources";

/**
 * QUICK PRESCRIPTION — «قالب‌ها» as a copy-source (§12, §24, §25).
 *
 * A template is a pharmacist-owned set of medication lines with NO patient
 * identity. Using one COPIES its lines into the current draft; it never
 * submits, never edits a submitted prescription and never claims to be a
 * recommendation (§13, §16, §17, §53). The wording stays neutral on purpose:
 * «قالب» / «قبلاً استفاده‌شده توسط شما».
 */
export default function TemplateSourceList({ onApplyLines, busy = false }) {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [expanded, setExpanded] = useState(null);

  // Debounced search (300ms) — the same rhythm the medication selector uses.
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const templates = usePrescriptionTemplates({ search: debounced });
  const favoriteMutation = useSetPrescriptionTemplateFavorite();
  const markUsed = useMarkPrescriptionTemplateUsed();

  const rows = useMemo(
    () => (Array.isArray(templates.data) ? templates.data : []),
    [templates.data],
  );

  const applyTemplate = (template) => {
    const lines = rowToLines(template, templateItemToLine);
    if (lines.length === 0) return;
    onApplyLines(lines, {
      source: "template",
      sourceLabel: template.name,
      templateId: template.template_id,
    });
    // Usage metadata is best-effort: it must never block or delay the draft.
    markUsed.mutate(template.template_id, { onError: () => {} });
  };

  return (
    <Stack spacing={2}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ sm: "center" }}>
        <TextField
          size="small"
          label="جست‌وجوی قالب"
          placeholder="نام قالب…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          inputProps={{ "aria-label": "جست‌وجوی قالب" }}
          sx={{ flex: 1, minWidth: 200 }}
        />
        <Link
          component={RouterLink}
          to="/pharmacy/prescription-templates"
          underline="hover"
          sx={{ whiteSpace: "nowrap", alignSelf: "center" }}
        >
          مدیریت قالب‌ها
        </Link>
      </Stack>

      {templates.isPending && (
        <Stack direction="row" spacing={1} alignItems="center">
          <CircularProgress size={16} aria-label="در حال دریافت قالب‌ها" />
          <Typography variant="caption" color="text.secondary">
            در حال دریافت قالب‌ها…
          </Typography>
        </Stack>
      )}

      {templates.isError && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => templates.refetch()}>
              تلاش مجدد
            </Button>
          }
        >
          دریافت قالب‌ها ناموفق بود؛ می‌توانید نسخه را دستی وارد کنید.
        </Alert>
      )}

      {!templates.isPending && !templates.isError && rows.length === 0 && (
        <Alert severity="info">
          {debounced
            ? "قالبی با این نام پیدا نشد."
            : "هنوز قالبی ندارید. بعد از چیدن داروها می‌توانید همین خطوط را به‌عنوان قالب ذخیره کنید تا دفعهٔ بعد یک‌کلیک شروع شود."}
        </Alert>
      )}

      <Stack spacing={1} data-testid="template-source-list">
        {rows.map((template) => {
          const isOpen = expanded === template.template_id;
          const lineCount = Array.isArray(template.items) ? template.items.length : 0;
          return (
            <Box
              key={template.template_id}
              data-testid={`template-source-${template.template_id}`}
              sx={{
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 2,
                p: 1.5,
                bgcolor: "background.paper",
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center">
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" noWrap fontWeight={600}>
                    {template.name}
                  </Typography>
                  <Stack direction="row" spacing={0.5} alignItems="center" sx={{ mt: 0.25 }}>
                    <Typography variant="caption" color="text.secondary">
                      {lineCount.toLocaleString("fa-IR")} دارو
                    </Typography>
                    {template.is_favorite && (
                      <Chip size="small" variant="outlined" label="پین‌شده" sx={{ height: 18 }} />
                    )}
                    {Number(template.use_count) > 0 && (
                      <Typography variant="caption" color="text.secondary">
                        · {Number(template.use_count).toLocaleString("fa-IR")} بار استفاده
                      </Typography>
                    )}
                  </Stack>
                </Box>

                <Tooltip title={template.is_favorite ? "برداشتن پین" : "پین کردن"}>
                  <IconButton
                    size="small"
                    aria-pressed={Boolean(template.is_favorite)}
                    aria-label={
                      template.is_favorite
                        ? `برداشتن پین قالب ${template.name}`
                        : `پین کردن قالب ${template.name}`
                    }
                    disabled={favoriteMutation.isPending}
                    onClick={() =>
                      favoriteMutation.mutate({
                        templateId: template.template_id,
                        isFavorite: !template.is_favorite,
                      })
                    }
                  >
                    {template.is_favorite ? (
                      <StarIcon fontSize="small" color="warning" />
                    ) : (
                      <StarBorderIcon fontSize="small" />
                    )}
                  </IconButton>
                </Tooltip>

                <IconButton
                  size="small"
                  aria-expanded={isOpen}
                  aria-label={isOpen ? `بستن پیش‌نمایش ${template.name}` : `پیش‌نمایش ${template.name}`}
                  onClick={() => setExpanded(isOpen ? null : template.template_id)}
                >
                  {isOpen ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
                </IconButton>

                <Button
                  size="small"
                  variant="contained"
                  disabled={busy || lineCount === 0}
                  onClick={() => applyTemplate(template)}
                  sx={{ textTransform: "none", whiteSpace: "nowrap" }}
                >
                  استفاده
                </Button>
              </Stack>

              <Collapse in={isOpen}>
                <Divider sx={{ my: 1 }} />
                <Stack spacing={0.5}>
                  {(template.items ?? []).map((item, index) => (
                    <Typography key={index} variant="caption" color="text.secondary">
                      • {item.medication_name ?? item.custom_name ?? "دارو"}
                      {item.dosage ? ` — دوز: ${item.dosage}` : ""}
                      {item.quantity ? ` — مقدار: ${item.quantity}` : ""}
                      {item.duration ? ` — مدت: ${item.duration}` : ""}
                      {item.instructions ? ` — ${item.instructions}` : ""}
                    </Typography>
                  ))}
                </Stack>
              </Collapse>
            </Box>
          );
        })}
      </Stack>
    </Stack>
  );
}
