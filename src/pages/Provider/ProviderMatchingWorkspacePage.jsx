import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  FormControlLabel,
  MenuItem,
  Paper,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { careMatchingApi, safetyApi } from "../../api/safetyMatchingApi";
import { normalizeApiError } from "../../api/http";

export default function ProviderMatchingWorkspacePage() {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState(null);

  const [acceptingRequests, setAcceptingRequests] = useState(true);
  const [maxConcurrentCases, setMaxConcurrentCases] = useState(5);
  const [supportedLanguagesText, setSupportedLanguagesText] = useState("fa");
  const [supportedAgeBands, setSupportedAgeBands] = useState([
    "under_18",
    "18_39",
    "40_64",
    "65_plus",
  ]);
  const [requireVerifiedSpecialty, setRequireVerifiedSpecialty] = useState(false);
  const [declineReasons, setDeclineReasons] = useState({});
  const [followupDrafts, setFollowupDrafts] = useState({});

  const [slotStart, setSlotStart] = useState("");
  const [slotEnd, setSlotEnd] = useState("");

  const eligibilityQ = useQuery({
    queryKey: ["providerMatching", "eligibility"],
    queryFn: () => careMatchingApi.getProviderEligibility(),
  });
  const profileQ = useQuery({
    queryKey: ["providerMatching", "profile"],
    queryFn: () => careMatchingApi.getProviderProfile(),
  });
  const offersQ = useQuery({
    queryKey: ["providerMatching", "offers"],
    queryFn: () => careMatchingApi.listProviderOffers(),
  });
  const assignmentsQ = useQuery({
    queryKey: ["providerMatching", "assignments"],
    queryFn: () => careMatchingApi.listProviderAssignments(),
  });

  useEffect(() => {
    if (profileQ.data?.profile) {
      setAcceptingRequests(Boolean(profileQ.data.profile.accepting_requests));
      setMaxConcurrentCases(profileQ.data.profile.advisory_max_active_cases ?? 5);
      if (Array.isArray(profileQ.data.profile.supported_languages)) {
        setSupportedLanguagesText(profileQ.data.profile.supported_languages.join(","));
      }
      if (Array.isArray(profileQ.data.profile.supported_age_bands)) {
        setSupportedAgeBands(profileQ.data.profile.supported_age_bands);
      }
      if (typeof profileQ.data.profile.requires_verified_specialty_for_topics === "boolean") {
        setRequireVerifiedSpecialty(profileQ.data.profile.requires_verified_specialty_for_topics);
      }
    }
  }, [profileQ.data]);

  const mutation = useMutation({
    mutationFn: (fn) => fn(),
    onSuccess: (res) => {
      setFeedback({
        severity: "success",
        message: res?.service_case?.case_id
          ? `جلسه مراقبت با شماره پرونده ${res.service_case.case_number} ایجاد شد.`
          : "اطلاعات با موفقیت به‌روزرسانی شد.",
      });
      queryClient.invalidateQueries({ queryKey: ["providerMatching"] });
    },
    onError: (err) => {
      const n = normalizeApiError(err);
      setFeedback({ severity: "error", message: n.message });
    },
  });

  const handleSaveAvailability = (e) => {
    e.preventDefault();
    const parsedLangs = supportedLanguagesText
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    mutation.mutate(() =>
      careMatchingApi.upsertProviderProfile({
        accepting_requests: acceptingRequests,
        allowed_modalities: ["text_consultation"],
        allowed_country_codes: ["IR"],
        supported_languages: parsedLangs.length ? parsedLangs : ["fa"],
        supported_age_bands: supportedAgeBands.length
          ? supportedAgeBands
          : ["under_18", "18_39", "40_64", "65_plus"],
        requires_verified_specialty_for_topics: requireVerifiedSpecialty,
        advisory_max_active_cases: Number(maxConcurrentCases),
      }),
    );
  };

  const handleAddSlot = (e) => {
    e.preventDefault();
    if (!slotStart || !slotEnd) return;
    mutation.mutate(() =>
      careMatchingApi.createProviderSlots({
        slots: [
          {
            starts_at: new Date(slotStart).toISOString(),
            ends_at: new Date(slotEnd).toISOString(),
            modality: "text_consultation",
          },
        ],
      }),
    );
  };

  const authError = profileQ.isError ? normalizeApiError(profileQ.error) : null;
  const elig = eligibilityQ.data;
  const isAvailable = (elig?.reasons ?? []).length === 0;

  return (
    <Box sx={{ p: 2 }}>
      <Stack spacing={2.5}>
        <Box>
          <Typography variant="h5" fontWeight={700}>
            میزکار تطبیق و نوبت‌دهی هوشمند (منطقه زمانی تهران)
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            مدیریت وضعیت پذیرش، ظرفیت و اسلات‌های زمانی، و پاسخ به پیشنهادهای تک‌نوبتی Sequential بدون تداخل.
          </Typography>
        </Box>

        {feedback && (
          <Alert severity={feedback.severity} onClose={() => setFeedback(null)}>
            {feedback.message}
          </Alert>
        )}

        {authError && (
          <Alert severity={authError.status === 403 ? "warning" : "error"}>
            {authError.message}
          </Alert>
        )}

        {elig && (
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
              <Typography variant="subtitle1" fontWeight={600}>
                وضعیت صلاحیت تطبیق زنده:
              </Typography>
              <Chip
                size="small"
                color={isAvailable ? "success" : "error"}
                label={isAvailable ? "واجد شرایط دریافت پیشنهاد" : "دارای محدودیت پذیرش"}
              />
              {(elig.reasons ?? []).length > 0 && (
                <Typography variant="body2" color="error">
                  علت‌ها: {elig.reasons.join("، ")}
                </Typography>
              )}
            </Stack>
          </Paper>
        )}

        <Paper variant="outlined" sx={{ p: 2 }} component="form" onSubmit={handleSaveAvailability}>
          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            تنظیمات پذیرش و ظرفیت عملیاتی (Asia/Tehran)
          </Typography>
          <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems="center" flexWrap="wrap" useFlexGap>
            <FormControlLabel
              control={
                <Switch
                  checked={acceptingRequests}
                  onChange={(e) => setAcceptingRequests(e.target.checked)}
                />
              }
              label="آماده دریافت پیشنهاد جدید"
            />
            <TextField
              type="number"
              size="small"
              label="ظرفیت توصیه‌شده پرونده هم‌زمان"
              value={maxConcurrentCases}
              onChange={(e) => setMaxConcurrentCases(e.target.value)}
              inputProps={{ min: 1, max: 100 }}
            />
            <TextField
              size="small"
              label="زبان‌های پشتیبانی‌شده (fa,en,ar)"
              value={supportedLanguagesText}
              onChange={(e) => setSupportedLanguagesText(e.target.value)}
            />
            <FormControlLabel
              control={
                <Switch
                  checked={requireVerifiedSpecialty}
                  onChange={(e) => setRequireVerifiedSpecialty(e.target.checked)}
                />
              }
              label="الزام تخصص تأییدشده برای موضوعات تخصصی"
            />
            <Button type="submit" variant="contained" disabled={mutation.isPending}>
              ذخیره وضعیت
            </Button>
          </Stack>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2 }} component="form" onSubmit={handleAddSlot}>
          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            افزودن اسلات نوبت‌دهی جدید
          </Typography>
          <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} alignItems="center">
            <TextField
              size="small"
              type="datetime-local"
              label="شروع اسلات"
              InputLabelProps={{ shrink: true }}
              value={slotStart}
              onChange={(e) => setSlotStart(e.target.value)}
              required
            />
            <TextField
              size="small"
              type="datetime-local"
              label="پایان اسلات"
              InputLabelProps={{ shrink: true }}
              value={slotEnd}
              onChange={(e) => setSlotEnd(e.target.value)}
              required
            />
            <Button type="submit" variant="outlined" disabled={mutation.isPending}>
              افزودن اسلات
            </Button>
          </Stack>

          {(profileQ.data?.slots ?? []).length > 0 && (
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 2 }}>
              {profileQ.data.slots.map((s) => (
                <Chip
                  key={s.slot_id}
                  label={`${new Date(s.starts_at).toLocaleString("fa-IR")} (${s.status})`}
                  onDelete={
                    s.status === "AVAILABLE" || s.status === "OPEN"
                      ? () => mutation.mutate(() => careMatchingApi.deleteProviderSlot(s.slot_id))
                      : undefined
                  }
                />
              ))}
            </Stack>
          )}
        </Paper>

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            صندوق پیشنهادهای اختصاصی Sequential
          </Typography>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>شماره ترتیب</TableCell>
                  <TableCell>شناسه پیشنهاد</TableCell>
                  <TableCell>وضعیت</TableCell>
                  <TableCell>مهلت پاسخ</TableCell>
                  <TableCell>اقدام</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(offersQ.data ?? []).map((offer) => (
                  <TableRow key={offer.offer_id}>
                    <TableCell>#{offer.sequence_no}</TableCell>
                    <TableCell>{offer.offer_id.slice(0, 8)}…</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        color={offer.status === "OFFERED" ? "warning" : "default"}
                        label={offer.status}
                      />
                    </TableCell>
                    <TableCell>{new Date(offer.expires_at).toLocaleString("fa-IR")}</TableCell>
                    <TableCell>
                      {offer.status === "OFFERED" ? (
                        <Stack direction="row" spacing={1}>
                          <Button
                            size="small"
                            variant="contained"
                            color="success"
                            onClick={() =>
                              mutation.mutate(() =>
                                careMatchingApi.respondProviderOffer(offer.offer_id, {
                                  decision: "ACCEPT",
                                }),
                              )
                            }
                          >
                            پذیرش پیشنهاد
                          </Button>
                          <TextField
                            select
                            size="small"
                            value={declineReasons[offer.offer_id] ?? "CAPACITY_FULL"}
                            onChange={(e) =>
                              setDeclineReasons((prev) => ({
                                ...prev,
                                [offer.offer_id]: e.target.value,
                              }))
                            }
                          >
                            <MenuItem value="CAPACITY_FULL">تکمیل ظرفیت</MenuItem>
                            <MenuItem value="OUT_OF_SCOPE">خارج از حیطه تخصصی</MenuItem>
                            <MenuItem value="TEMPORARILY_UNAVAILABLE">عدم دسترسی موقت</MenuItem>
                          </TextField>
                          <Button
                            size="small"
                            variant="outlined"
                            color="error"
                            onClick={() =>
                              mutation.mutate(() =>
                                careMatchingApi.respondProviderOffer(offer.offer_id, {
                                  decision: "DECLINE",
                                  reason:
                                    declineReasons[offer.offer_id] ?? "CAPACITY_FULL",
                                }),
                              )
                            }
                          >
                            رد
                          </Button>
                        </Stack>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {!offersQ.isLoading && (offersQ.data ?? []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} align="center">
                      پیشنهادی در صف انتظار نیست.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            تخصیص‌های تأییدشده و شروع جلسه مراقبت
          </Typography>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>شناسه تخصیص</TableCell>
                  <TableCell>وضعیت</TableCell>
                  <TableCell>پرونده مشاوره</TableCell>
                  <TableCell>شروع جلسه</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(assignmentsQ.data ?? []).map((a) => (
                  <TableRow key={a.assignment_id}>
                    <TableCell>{a.assignment_id.slice(0, 8)}…</TableCell>
                    <TableCell>{a.status}</TableCell>
                    <TableCell>{a.service_case_id ? a.service_case_id.slice(0, 8) + "…" : "در انتظار شروع"}</TableCell>
                    <TableCell>
                      {a.status === "ASSIGNED" && (
                        <Button
                          size="small"
                          variant="contained"
                          onClick={() =>
                            mutation.mutate(() => careMatchingApi.startCareSession(a.assignment_id))
                          }
                        >
                          شروع جلسه مراقبت (CareSession)
                        </Button>
                      )}
                      {a.status === "SESSION_STARTED" && a.service_case_id && (
                        <Stack direction={{ xs: "column", md: "row" }} spacing={1}>
                          <TextField
                            size="small"
                            placeholder="علائم هشدار پیگیری پس از مشاوره"
                            value={followupDrafts[a.service_case_id] ?? ""}
                            onChange={(e) =>
                              setFollowupDrafts((prev) => ({
                                ...prev,
                                [a.service_case_id]: e.target.value,
                              }))
                            }
                          />
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() =>
                              mutation.mutate(() =>
                                safetyApi.createFollowup(a.service_case_id, {
                                  followup_type: "POST_CONSULTATION_GUIDANCE",
                                  warning_signs_fa:
                                    followupDrafts[a.service_case_id] ||
                                    "تب بالا، تنگی نفس یا تشدید علائم",
                                  action_plan_fa:
                                    "در صورت بروز علائم هشدار فوراً با ۱۱۵ تماس بگیرید.",
                                }),
                              )
                            }
                          >
                            ثبت پیگیری ایمنی
                          </Button>
                        </Stack>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {!assignmentsQ.isLoading && (assignmentsQ.data ?? []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} align="center">
                      تخصیص فعالی وجود ندارد.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      </Stack>
    </Box>
  );
}
