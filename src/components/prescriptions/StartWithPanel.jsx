import { useState } from "react";
import {
  Box,
  Button,
  Paper,
  Stack,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";
import NotesIcon from "@mui/icons-material/Notes";
import HistoryIcon from "@mui/icons-material/History";
import StarIcon from "@mui/icons-material/Star";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";

import TemplateSourceList from "./TemplateSourceList";
import PatientHistoryList from "./PatientHistoryList";
import RecentMedicationList from "./RecentMedicationList";

/**
 * QUICK PRESCRIPTION — the «شروع با» area (§12).
 *
 * Four honest starting points, no ranking and no inference:
 *   1. قالب‌ها                     — pharmacist-owned, patient-independent
 *   2. نسخه‌های قبلی این بیمار     — this pharmacist's own submitted rows
 *   3. داروهای اخیر / علاقه‌مندی‌ها — explicit lists only
 *   4. نسخهٔ خالی                  — always available, never hidden
 *
 * Choosing a source COPIES lines into the draft; nothing is submitted here and
 * no existing record is modified (§13, §16, §17).
 */
export default function StartWithPanel({
  patientId,
  onApplyLines,
  onAppendLine,
  onStartBlank,
  busy = false,
  hasLines = false,
}) {
  const [tab, setTab] = useState(0);

  return (
    <Paper
      variant="outlined"
      sx={{ p: 2, borderRadius: 3, mb: 3 }}
      data-testid="start-with-panel"
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1}
        alignItems={{ sm: "center" }}
        sx={{ mb: 1 }}
      >
        <Box sx={{ flex: 1 }}>
          <Typography variant="subtitle1" fontWeight={700}>
            شروع با
          </Typography>
          <Typography variant="caption" color="text.secondary">
            از قالب، نسخهٔ قبلی همین بیمار، داروهای اخیر یا یک نسخهٔ خالی شروع
            کنید. انتخاب شما فقط خطوط را در پیش‌نویس کپی می‌کند و چیزی ثبت
            نمی‌شود.
          </Typography>
        </Box>
        <Button
          size="small"
          variant={hasLines ? "outlined" : "contained"}
          startIcon={<AddCircleOutlineIcon />}
          onClick={onStartBlank}
          disabled={busy}
          data-testid="start-blank-button"
          sx={{ textTransform: "none", whiteSpace: "nowrap" }}
        >
          نسخهٔ خالی
        </Button>
      </Stack>

      <Tabs
        value={tab}
        onChange={(event, value) => setTab(value)}
        variant="scrollable"
        scrollButtons="auto"
        aria-label="منابع شروع نسخه"
        sx={{ minHeight: 40, mb: 2 }}
      >
        <Tab icon={<NotesIcon fontSize="small" />} iconPosition="start" label="قالب‌ها" sx={{ minHeight: 40 }} />
        <Tab
          icon={<HistoryIcon fontSize="small" />}
          iconPosition="start"
          label="نسخه‌های قبلی این بیمار"
          sx={{ minHeight: 40 }}
        />
        <Tab
          icon={<StarIcon fontSize="small" />}
          iconPosition="start"
          label="داروهای اخیر و علاقه‌مندی‌ها"
          sx={{ minHeight: 40 }}
        />
      </Tabs>

      <Box role="tabpanel" aria-label="پانل منبع شروع" data-testid={`start-with-tab-${tab}`}>
        {tab === 0 && (
          <TemplateSourceList onApplyLines={onApplyLines} busy={busy} />
        )}
        {tab === 1 && (
          <PatientHistoryList
            patientId={patientId}
            onApplyLines={onApplyLines}
            busy={busy}
          />
        )}
        {tab === 2 && (
          <RecentMedicationList
            patientId={patientId}
            onAppendLine={onAppendLine}
            busy={busy}
          />
        )}
      </Box>
    </Paper>
  );
}
