import { useMemo } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";
import AddIcon from "@mui/icons-material/Add";

import {
  useAddFavoriteMedication,
  useFavoriteMedications,
  usePatientPrescriptionHistory,
  useRemoveFavoriteMedication,
} from "../../api/hooks";
import {
  deriveRecentMedications,
  makeLine,
} from "../../utils/prescriptionSources";

/**
 * QUICK PRESCRIPTION — «داروهای اخیر» + «علاقه‌مندی‌ها» (§19).
 *
 * Two honest lists, both explicit:
 *  - recently used = what THIS pharmacist previously wrote for THIS connected
 *    patient (derived from their own submitted prescriptions, newest first);
 *  - favorites = medications the pharmacist starred themselves.
 * Neither is a recommendation, neither is scored or inferred, and the wording
 * stays neutral («قبلاً برای این بیمار ثبت شده» / «علاقه‌مندی شما»).
 */
export default function RecentMedicationList({ patientId, onAppendLine, busy = false }) {
  const history = usePatientPrescriptionHistory(patientId, { limit: 20 });
  const favorites = useFavoriteMedications();
  const addFavorite = useAddFavoriteMedication();
  const removeFavorite = useRemoveFavoriteMedication();

  const recent = useMemo(
    () => deriveRecentMedications(Array.isArray(history.data) ? history.data : []),
    [history.data],
  );

  const favoriteRows = useMemo(
    () => (Array.isArray(favorites.data) ? favorites.data : []),
    [favorites.data],
  );

  const favoriteIds = useMemo(
    () => new Set(favoriteRows.map((row) => row.medication_id)),
    [favoriteRows],
  );

  const appendRecent = (entry) => {
    const line = makeLine({
      medicationId: entry.medicationId,
      medicationName: entry.medicationName,
      customName: entry.customName,
      dosage: entry.dosage,
      quantity: entry.quantity,
      duration: entry.duration,
      instructions: entry.instructions,
    });
    if (line) onAppendLine(line, { source: "recent-medication" });
  };

  const appendFavorite = (row) => {
    const line = makeLine({
      medicationId: row.medication_id,
      medicationName: row.medication_name ?? "",
    });
    if (line) onAppendLine(line, { source: "favorite-medication" });
  };

  const toggleFavorite = (medicationId, isFavorite) => {
    if (!medicationId) return;
    if (isFavorite) removeFavorite.mutate(medicationId);
    else addFavorite.mutate(medicationId);
  };

  return (
    <Stack spacing={2}>
      {/* ---------------- recently used (patient-scoped) ---------------- */}
      <Box>
        <Typography variant="subtitle2" gutterBottom>
          اخیراً برای این بیمار ثبت شده
        </Typography>

        {history.isPending && (
          <Stack direction="row" spacing={1} alignItems="center">
            <CircularProgress size={16} aria-label="در حال دریافت داروهای اخیر" />
            <Typography variant="caption" color="text.secondary">
              در حال دریافت…
            </Typography>
          </Stack>
        )}

        {history.isError && (
          <Alert severity="error">دریافت داروهای اخیر ناموفق بود.</Alert>
        )}

        {!history.isPending && !history.isError && recent.length === 0 && (
          <Typography variant="caption" color="text.secondary">
            {patientId
              ? "دارویی در نسخه‌های قبلی این بیمار پیدا نشد."
              : "ابتدا بیمار را انتخاب کنید تا داروهای اخیر او دیده شود."}
          </Typography>
        )}

        <Stack spacing={1} data-testid="recent-medication-list">
          {recent.map((entry) => (
            <Stack
              key={entry.medicationId}
              direction="row"
              spacing={1}
              alignItems="center"
              data-testid={`recent-medication-${entry.medicationId}`}
              sx={{
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 2,
                p: 1,
                bgcolor: "background.paper",
              }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" noWrap fontWeight={600}>
                  {entry.medicationName || entry.customName || "دارو"}
                </Typography>
                <Typography variant="caption" color="text.secondary" noWrap>
                  {[entry.dosage && `دوز: ${entry.dosage}`, entry.quantity && `مقدار: ${entry.quantity}`, entry.duration && `مدت: ${entry.duration}`]
                    .filter(Boolean)
                    .join(" · ") || "بدون مقادیر ثبت‌شده"}
                </Typography>
              </Box>

              <Tooltip title={favoriteIds.has(entry.medicationId) ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}>
                <IconButton
                  size="small"
                  aria-pressed={favoriteIds.has(entry.medicationId)}
                  aria-label={
                    favoriteIds.has(entry.medicationId)
                      ? `حذف ${entry.medicationName || "دارو"} از علاقه‌مندی‌ها`
                      : `افزودن ${entry.medicationName || "دارو"} به علاقه‌مندی‌ها`
                  }
                  disabled={addFavorite.isPending || removeFavorite.isPending}
                  onClick={() => toggleFavorite(entry.medicationId, favoriteIds.has(entry.medicationId))}
                >
                  {favoriteIds.has(entry.medicationId) ? (
                    <StarIcon fontSize="small" color="warning" />
                  ) : (
                    <StarBorderIcon fontSize="small" />
                  )}
                </IconButton>
              </Tooltip>

              <Button
                size="small"
                variant="outlined"
                startIcon={<AddIcon />}
                disabled={busy}
                onClick={() => appendRecent(entry)}
                sx={{ textTransform: "none", whiteSpace: "nowrap" }}
              >
                افزودن
              </Button>
            </Stack>
          ))}
        </Stack>
      </Box>

      <Divider />

      {/* ---------------- explicit favorites ---------------- */}
      <Box>
        <Typography variant="subtitle2" gutterBottom>
          علاقه‌مندی‌های شما
        </Typography>

        {favorites.isPending && (
          <Stack direction="row" spacing={1} alignItems="center">
            <CircularProgress size={16} aria-label="در حال دریافت علاقه‌مندی‌ها" />
            <Typography variant="caption" color="text.secondary">
              در حال دریافت…
            </Typography>
          </Stack>
        )}

        {favorites.isError && (
          <Alert severity="error">دریافت علاقه‌مندی‌ها ناموفق بود.</Alert>
        )}

        {!favorites.isPending && !favorites.isError && favoriteRows.length === 0 && (
          <Typography variant="caption" color="text.secondary">
            هنوز دارویی را پین نکرده‌اید. با ستارهٔ کنار هر دارو آن را به این فهرست
            اضافه کنید؛ این فهرست فقط میان‌بر شماست، نه توصیه.
          </Typography>
        )}

        <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", gap: 1 }} data-testid="favorite-medication-list">
          {favoriteRows.map((row) => (
            <Chip
              key={row.medication_id}
              label={row.medication_name ?? "دارو"}
              onDelete={() => toggleFavorite(row.medication_id, true)}
              deleteIcon={
                <Tooltip title="حذف از علاقه‌مندی‌ها">
                  <StarIcon fontSize="small" color="warning" />
                </Tooltip>
              }
              onClick={() => appendFavorite(row)}
              clickable
              disabled={busy}
              data-testid={`favorite-medication-${row.medication_id}`}
            />
          ))}
        </Stack>
      </Box>
    </Stack>
  );
}
