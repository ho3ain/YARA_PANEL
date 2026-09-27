import { Box, Button, Stack, Tooltip, Typography } from "@mui/material";

/**
 * QUICK PRESCRIPTION — §20 «مقادیر قبلی» for ONE medication line.
 *
 * STRICTLY FACTUAL: it shows what THIS pharmacist previously wrote for THIS
 * connected patient, with neutral wording («قبلاً برای این بیمار ثبت شده»).
 * It never ranks options, never labels anything as appropriate/recommended,
 * never pre-fills silently — copying a value is an explicit pharmacist action,
 * and the pharmacist stays the author of the prescription (§53).
 */
export default function PreviousValueHints({ values = [], onApply, disabled = false }) {
  if (!Array.isArray(values) || values.length === 0) return null;

  const describe = (value) =>
    [
      value.dosage && `دوز: ${value.dosage}`,
      value.quantity && `مقدار: ${value.quantity}`,
      value.duration && `مدت: ${value.duration}`,
      value.instructions && value.instructions,
    ]
      .filter(Boolean)
      .join(" · ");

  return (
    <Box data-testid="previous-value-hints" sx={{ mt: 1 }}>
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.5 }}>
        قبلاً برای این بیمار ثبت شده (فقط یادآوری مقادیر خودتان — تصمیم با شماست):
      </Typography>
      <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", gap: 1 }}>
        {values.slice(0, 3).map((value, index) => {
          const label = describe(value);
          const when = value.prescriptionDate
            ? `نسخهٔ ${new Date(value.prescriptionDate).toLocaleDateString("fa-IR")}`
            : "نسخهٔ قبلی";
          return (
            <Stack
              key={`${value.prescriptionId ?? "prev"}-${index}`}
              direction="row"
              spacing={0.5}
              alignItems="center"
              data-testid={`previous-value-${index}`}
              sx={{
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 999,
                pl: 1.25,
                pr: 0.5,
                py: 0.25,
                bgcolor: "background.paper",
              }}
            >
              <Tooltip title={when}>
                <Typography variant="caption" color="text.secondary">
                  {label || "بدون مقادیر ثبت‌شده"}
                </Typography>
              </Tooltip>
              <Button
                size="small"
                variant="text"
                disabled={disabled || !label}
                onClick={() => onApply(value)}
                aria-label={`کپی مقادیر ${when}`}
                sx={{ minWidth: "auto", px: 1, textTransform: "none" }}
              >
                کپی
              </Button>
            </Stack>
          );
        })}
      </Stack>
    </Box>
  );
}
