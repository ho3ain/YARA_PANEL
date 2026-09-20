import { Alert, AlertTitle, Chip, Stack, Typography } from "@mui/material";

/**
 * Phase-2 interaction check display (task §21/§22 — truthfulness is P0).
 *
 * Every backend answer gets its OWN honest state; none of them may masquerade
 * as another:
 *   no patient / no medication → a neutral hint (nothing was checked)
 *   check in flight            → "در حال بررسی…"
 *   check FAILED               → «بررسی تداخل در دسترس نیست» — NEVER rendered
 *                                 as "no interaction" (that would be a fake
 *                                 safety claim, TRUTH-005)
 *   ok, empty list             → «تداخلی شناسایی نشد» — scoped honestly to
 *                                 what the engine actually checked (the
 *                                 patient's ACTIVE medications)
 *   ok, rows                   → the REAL severities (LOW/MODERATE/HIGH)
 */
const SEVERITY_META = {
  LOW: { label: "خفیف", color: "info" },
  MODERATE: { label: "متوسط", color: "warning" },
  HIGH: { label: "شدید", color: "error" },
};

export function severityLabel(severity) {
  return SEVERITY_META[severity]?.label ?? String(severity ?? "");
}

export default function DrugInteractionAlert({
  hasPatient,
  hasMedication,
  isPending,
  isError,
  interactions,
}) {
  if (!hasMedication) return null;

  if (!hasPatient) {
    return (
      <Alert severity="info" variant="outlined" sx={{ mt: 1 }}>
        برای بررسی تداخل، ابتدا بیمار را انتخاب کنید.
      </Alert>
    );
  }

  if (isPending) {
    return (
      <Alert severity="info" variant="outlined" sx={{ mt: 1 }}>
        در حال بررسی تداخل…
      </Alert>
    );
  }

  if (isError) {
    // Honest unavailability — never "no interaction".
    return (
      <Alert severity="warning" sx={{ mt: 1 }}>
        بررسی تداخل در دسترس نیست.
      </Alert>
    );
  }

  const rows = Array.isArray(interactions) ? interactions : [];

  if (rows.length === 0) {
    return (
      <Alert severity="success" variant="outlined" sx={{ mt: 1 }}>
        تداخلی شناسایی نشد (بر پایهٔ داروهای فعال ثبت‌شدهٔ بیمار).
      </Alert>
    );
  }

  return (
    <Alert severity="warning" sx={{ mt: 1 }}>
      <AlertTitle>تداخل دارویی شناسایی شد</AlertTitle>
      <Stack spacing={1}>
        {rows.map((item) => (
          <Stack
            key={item.id}
            direction="row"
            spacing={1}
            alignItems="center"
            useFlexGap
            flexWrap="wrap"
          >
            <Chip
              size="small"
              color={SEVERITY_META[item.severity]?.color ?? "default"}
              label={`شدت: ${severityLabel(item.severity)}`}
            />
            <Typography variant="body2">
              {item.medication_a_name ?? "داروی اول"} ↔{" "}
              {item.medication_b_name ?? "داروی دوم"}
            </Typography>
            {item.description && (
              <Typography variant="caption" color="text.secondary">
                {item.description}
              </Typography>
            )}
          </Stack>
        ))}
      </Stack>
    </Alert>
  );
}
