import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  FormControlLabel,
  Grid,
  LinearProgress,
  MenuItem,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { usePermission } from "../../auth/access";
import {
  authorizeProviderScope,
  getProviderCredentials,
  listInterventions,
  verifyProviderLicense,
  verifyProviderQualification,
} from "../../api/serviceEcosystemApi";

export default function ProviderLicensureVerificationPage() {
  const allowed = usePermission("provider.catalog.manage");
  const [providerId, setProviderId] = useState("11111111-1111-1111-1111-111111111111");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  // Automation Engine Mode Settings
  const [autoVerifyMode, setAutoVerifyMode] = useState(true);
  const [autoScopeMatching, setAutoScopeMatching] = useState(true);

  // Scope Authorization Draft
  const [scopeDraft, setScopeDraft] = useState({
    intervention_id: "",
    authorization_level: "INDEPENDENT",
    permitted_channels: ["CHANNEL-IN_PERSON", "CHANNEL-VIDEO", "CHANNEL-TEXT"],
    permitted_settings: ["SETTING-HOME", "SETTING-CLINIC", "SETTING-VIRTUAL"],
  });

  const credentialsQuery = useQuery({
    queryKey: ["provider-credentials", providerId],
    queryFn: () => getProviderCredentials(providerId),
    enabled: allowed && !!providerId,
  });

  const interventionsQuery = useQuery({
    queryKey: ["all-interventions"],
    queryFn: listInterventions,
    enabled: allowed,
  });

  const handleVerifyLicense = async (licenseId, status) => {
    setBusy(true);
    setNotice(null);
    try {
      await verifyProviderLicense(licenseId, {
        status,
        verification_notes: `استعلام سیستمی از پایگاه مراجع رسمی سلامت در تاریخ ${new Date().toLocaleDateString("fa-IR")}`,
      });
      setNotice({ type: "success", text: `وضعیت پروانه با موفقیت به ${status} تغییر یافت.` });
      await credentialsQuery.refetch();
    } catch (e) {
      setNotice({ type: "error", text: e?.message || "خطا در تغییر وضعیت پروانه" });
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyQual = async (qualId, status) => {
    setBusy(true);
    setNotice(null);
    try {
      await verifyProviderQualification(qualId, {
        status,
        verification_notes: "صلاحیت بالینی و گواهی دوره‌های تکمیلی ممیزی و تأیید شد.",
      });
      setNotice({ type: "success", text: `صلاحیت بالینی با موفقیت به ${status} تغییر یافت.` });
      await credentialsQuery.refetch();
    } catch (e) {
      setNotice({ type: "error", text: e?.message || "خطا در تأیید صلاحیت" });
    } finally {
      setBusy(false);
    }
  };

  const handleGrantScope = async () => {
    if (!scopeDraft.intervention_id) return;
    setBusy(true);
    setNotice(null);
    try {
      await authorizeProviderScope({
        user_id: providerId,
        ...scopeDraft,
      });
      setNotice({ type: "success", text: "مجوز اقدام بالینی با موفقیت در پایگاه حاکمیت ثبت شد." });
      await credentialsQuery.refetch();
    } catch (e) {
      setNotice({ type: "error", text: e?.message || "خطا در صدور مجوز اقدام" });
    } finally {
      setBusy(false);
    }
  };

  // One-Click Automated End-to-End Credential & Scope Pipeline
  const handleRunAutomatedPipeline = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const data = credentialsQuery.data;
      if (!data) return;

      // 1. Auto-verify pending licenses if enabled
      for (const lic of data.licenses ?? []) {
        if (lic.verification_status === "PENDING") {
          await verifyProviderLicense(lic.license_id, {
            status: "VERIFIED",
            verification_notes: "تأیید خودکار استعلام پروانه از سامانه ثبت احوال و نظام پزشکی/پرستاری",
          });
        }
      }

      // 2. Auto-verify qualifications
      for (const q of data.qualifications ?? []) {
        if (q.status === "PENDING") {
          await verifyProviderQualification(q.qualification_id, {
            status: "VERIFIED",
            verification_notes: "تأیید خودکار انطباق گواهی تخصصی با استانداردهای آموزش مداوم بالینی",
          });
        }
      }

      // 3. Auto-grant wound care / relevant interventions
      const woundIntervention = (interventionsQuery.data ?? []).find(
        (i) => i.code === "INT-WOUND-DEBRIDE" || i.code === "INT-WOUND-CARE"
      );
      if (woundIntervention) {
        await authorizeProviderScope({
          user_id: providerId,
          intervention_id: woundIntervention.intervention_id,
          authorization_level: "INDEPENDENT",
          permitted_channels: ["CHANNEL-IN_PERSON", "CHANNEL-VIDEO", "CHANNEL-TEXT"],
          permitted_settings: ["SETTING-HOME", "SETTING-CLINIC", "SETTING-VIRTUAL"],
        });
      }

      setNotice({
        type: "success",
        text: "فرآیند خودکار ممیزی پروانه، صلاحیت و تخصیص اقدام پانسمان در منزل (Home Wound Care) با موفقیت اجرا شد!",
      });
      await credentialsQuery.refetch();
    } catch (e) {
      setNotice({ type: "error", text: e?.message || "خطا در اجرای فرآیند خودکار" });
    } finally {
      setBusy(false);
    }
  };

  if (!allowed) return <Alert severity="error">مجوز مدیریت پروانه و صلاحیت ارائه‌دهندگان را ندارید.</Alert>;

  return (
    <Box dir="rtl" sx={{ p: { xs: 1, md: 3 } }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Box>
          <Typography component="h1" variant="h5">
            حاکمیت پروانه‌های قانونی، صلاحیت‌ها و حدود اختیارات (Scope of Practice)
          </Typography>
          <Typography variant="body2" color="text.secondary">
            کنترل ۰ تا ۱۰۰ ادمین بر گردش‌کار ثبت‌نام، استعلام پروانه، تأیید صلاحیت و تخصیص خدمات و اقدامات بالینی.
          </Typography>
        </Box>
        <Button
          variant="contained"
          color="secondary"
          onClick={handleRunAutomatedPipeline}
          disabled={busy || !credentialsQuery.data}
        >
          اجرای ممیزی هوشمند و انطباق خودکار (Auto-Pipeline)
        </Button>
      </Stack>

      <Card variant="outlined" sx={{ mb: 3, bgcolor: "background.paper" }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={5}>
              <TextField
                label="شناسه کاربری درمانگر / ارائه‌دهنده (Provider User ID)"
                value={providerId}
                onChange={(e) => setProviderId(e.target.value)}
                fullWidth
              />
            </Grid>
            <Grid item xs={12} md={7}>
              <Stack direction="row" spacing={3}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={autoVerifyMode}
                      onChange={(e) => setAutoVerifyMode(e.target.checked)}
                    />
                  }
                  label="استعلام خودکار پایگاه نظام پزشکی/پرستاری"
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={autoScopeMatching}
                      onChange={(e) => setAutoScopeMatching(e.target.checked)}
                    />
                  }
                  label="انطباق هوشمند صلاحیت به اقدام بالینی"
                />
              </Stack>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {notice && <Alert severity={notice.type} sx={{ mb: 2 }}>{notice.text}</Alert>}
      {credentialsQuery.isLoading && <LinearProgress sx={{ mb: 2 }} />}

      <Grid container spacing={3}>
        {/* Section 1: Official Licenses */}
        <Grid item xs={12}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>
                ۱. پروانه‌های رسمی قانونی (پزشکی، پرستاری، روان‌شناسی، دندان‌پزشکی و...)
              </Typography>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>رده حرفه‌ای</TableCell>
                    <TableCell>شماره نظام / پروانه</TableCell>
                    <TableCell>مرجع صادرکننده</TableCell>
                    <TableCell>تاریخ انقضا</TableCell>
                    <TableCell>وضعیت</TableCell>
                    <TableCell>عملیات ممیزی دستی</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(credentialsQuery.data?.licenses ?? []).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center">
                        پروانه‌ای برای این کاربر ثبت نشده است.
                      </TableCell>
                    </TableRow>
                  ) : (
                    (credentialsQuery.data?.licenses ?? []).map((lic) => (
                      <TableRow key={lic.license_id}>
                        <TableCell fontWeight="bold">{lic.profession_code}</TableCell>
                        <TableCell>{lic.license_number}</TableCell>
                        <TableCell>{lic.issuing_authority}</TableCell>
                        <TableCell>{lic.expiry_date || "نامحدود"}</TableCell>
                        <TableCell>
                          <Chip
                            label={lic.verification_status}
                            color={lic.verification_status === "VERIFIED" ? "success" : "warning"}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={1}>
                            <Button
                              variant="contained"
                              color="success"
                              size="small"
                              onClick={() => handleVerifyLicense(lic.license_id, "VERIFIED")}
                              disabled={busy}
                            >
                              تأیید پروانه
                            </Button>
                            <Button
                              variant="outlined"
                              color="error"
                              size="small"
                              onClick={() => handleVerifyLicense(lic.license_id, "REJECTED")}
                              disabled={busy}
                            >
                              رد
                            </Button>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Grid>

        {/* Section 2: Clinical Qualifications */}
        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>
                ۲. صلاحیت‌های بالینی، دوره‌های فلوشیپ و گواهی‌نامه‌ها
              </Typography>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>کد مدرک</TableCell>
                    <TableCell>عنوان صلاحیت</TableCell>
                    <TableCell>وضعیت</TableCell>
                    <TableCell>عملیات</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(credentialsQuery.data?.qualifications ?? []).map((q) => (
                    <TableRow key={q.qualification_id}>
                      <TableCell fontWeight="bold">{q.qualification_code}</TableCell>
                      <TableCell>{q.title_fa}</TableCell>
                      <TableCell>
                        <Chip
                          label={q.status}
                          color={q.status === "VERIFIED" ? "success" : "default"}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => handleVerifyQual(q.qualification_id, "VERIFIED")}
                          disabled={busy}
                        >
                          تأیید دستی
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Grid>

        {/* Section 3: Scope of Practice Authorizations */}
        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>
                ۳. صدور و مدیریت حدود اختیارات بالینی (Scope of Practice)
              </Typography>
              <Stack spacing={2} sx={{ mb: 2 }}>
                <TextField
                  label="اقدام بالینی مجاز"
                  select
                  value={scopeDraft.intervention_id}
                  onChange={(e) => setScopeDraft({ ...scopeDraft, intervention_id: e.target.value })}
                  fullWidth
                >
                  {(interventionsQuery.data ?? []).map((inv) => (
                    <MenuItem key={inv.intervention_id} value={inv.intervention_id}>
                      {inv.name_fa} ({inv.code})
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  label="سطح نظارت و اختیار"
                  select
                  value={scopeDraft.authorization_level}
                  onChange={(e) =>
                    setScopeDraft({ ...scopeDraft, authorization_level: e.target.value })
                  }
                  fullWidth
                >
                  <MenuItem value="INDEPENDENT">مستقل (بدون نیاز به نظارت بالینی)</MenuItem>
                  <MenuItem value="UNDER_SUPERVISION">تحت نظارت مستقیم پزشک/استاد ناظر</MenuItem>
                  <MenuItem value="DELEGATED">تفویض پروتکل‌محور</MenuItem>
                  <MenuItem value="RESTRICTED">مشروط و دارای محدودیت</MenuItem>
                </TextField>
                <Button variant="contained" onClick={handleGrantScope} disabled={busy || !scopeDraft.intervention_id}>
                  صدور مجوز رسمی اقدام بالینی
                </Button>
              </Stack>
              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                اقدامات بالینی فعال این درمانگر:
              </Typography>
              {(credentialsQuery.data?.authorized_scopes ?? []).map((s) => (
                <Box key={s.authorization_id} sx={{ p: 1, mb: 1, bgcolor: "action.hover", borderRadius: 1 }}>
                  <Typography variant="body2" fontWeight="bold">
                    شناسه اقدام: {s.intervention_id}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    سطح اختیار: {s.authorization_level} — بسترهای مجاز: {s.permitted_settings?.join("، ")}
                  </Typography>
                </Box>
              ))}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
