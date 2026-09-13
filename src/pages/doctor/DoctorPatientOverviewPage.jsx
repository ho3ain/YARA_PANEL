import { useNavigate, useParams } from "react-router";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";

import { useDoctorPatientOverview } from "../../api/hooks";

const faDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(date);
};

/**
 * OPS-081 — /doctor/patients/:id — the policy-decided patient overview.
 *
 * MINIMUM PROJECTION ONLY (the server decides, never the client): L0
 * identity + relationship metadata + one L1 aggregate (medication-plan
 * total). No measurements, symptoms, notes or L2+ sections are rendered —
 * those would be fabricated UI, not data.
 *
 * A 403 HEALTH_ACCESS_DENIED means «not currently connected» — the message
 * is identical for never-connected and revoked (non-disclosure by design).
 */
export default function DoctorPatientOverviewPage() {
  const { id: patientId } = useParams();
  const navigate = useNavigate();
  const { data, isPending, isError, error } = useDoctorPatientOverview(patientId);

  if (isPending) {
    return (
      <Box sx={{ display: "grid", placeItems: "center", py: 10 }}>
        <CircularProgress aria-label="در حال دریافت پرونده بیمار" />
      </Box>
    );
  }

  const status = isError ? error?.status ?? error?.response?.status : null;
  if (isError) {
    const title =
      status === 403
        ? "این بیمار در فهرست بیماران شما نیست"
        : status === 404
          ? "بیمار یافت نشد"
          : "خطا در دریافت اطلاعات بیمار";
    const message =
      status === 403
        ? "دسترسی پزشک فقط از طریق ارتباط فعال ثبت‌شده در سامانه برقرار می‌شود. اگر ارتباط قطع شده باشد، دسترسی بلافاصله بسته است."
        : status === 404
          ? null
          : "دوباره تلاش کنید.";
    return (
      <Box sx={{ p: { xs: 2, md: 3 } }}>
        <Alert severity={status && status < 500 ? "warning" : "error"}>
          <Typography variant="subtitle1" fontWeight={700}>
            {title}
          </Typography>
          {message ? <Typography variant="body2">{message}</Typography> : null}
        </Alert>
        <Button
          variant="contained"
          sx={{ mt: 2 }}
          onClick={() => navigate("/doctor/patients")}
        >
          بازگشت به بیماران من
        </Button>
      </Box>
    );
  }

  const patient = data?.patient ?? {};
  const relationship = data?.relationship ?? {};
  const plans = data?.care_summary?.medication_plans ?? { total: 0 };
  const fullName =
    [patient.first_name, patient.last_name].filter(Boolean).join(" ") ||
    "بدون نام ثبت‌شده";
  const permissions = Array.isArray(relationship.permissions)
    ? relationship.permissions
    : [];

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 720, mx: "auto" }}>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        {fullName}
      </Typography>
      <Typography variant="body2" color="text.secondary">
        شناسه پرونده: <code>{patient.patient_id}</code>
      </Typography>

      <Divider sx={{ my: 2 }} />

      <Stack spacing={1.5}>
        <Box>
          <Typography variant="subtitle2" color="text.secondary">
            وضعیت ارتباط
          </Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 0.5, flexWrap: "wrap" }}>
            <Chip label="ارتباط فعال" color="success" size="small" />
            {relationship.connected_at ? (
              <Chip
                size="small"
                variant="outlined"
                label={`شروع ارتباط: ${faDate(relationship.connected_at)}`}
              />
            ) : null}
          </Stack>
        </Box>

        <Box>
          <Typography variant="subtitle2" color="text.secondary">
            دسترسی‌های ثبت‌شده در ارتباط
          </Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 0.5, flexWrap: "wrap" }}>
            {permissions.length > 0 ? (
              permissions.map((permission) => (
                <Chip key={permission} label={permission} size="small" variant="outlined" />
              ))
            ) : (
              <Typography variant="body2">دسترسی خاصی ثبت نشده است.</Typography>
            )}
          </Stack>
        </Box>

        <Box>
          <Typography variant="subtitle2" color="text.secondary">
            خلاصه مراقبت
          </Typography>
          <Typography variant="body1" sx={{ mt: 0.5 }}>
            {Number(plans.total ?? 0).toLocaleString("fa-IR")} برنامه دارویی
            ثبت‌شده
          </Typography>
        </Box>
      </Stack>
    </Box>
  );
}
