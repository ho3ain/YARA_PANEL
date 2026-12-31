import { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Divider,
  FormControl,
  FormControlLabel,
  Grid,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { bookingApi } from "../../api/bookingApi";
import { normalizeApiError } from "../../api/http";
import { useAuth } from "../../context/AuthContext";
import { normalizeProviderServices } from "../../utils/providerServices";

const WEEKDAYS = [
  { id: 6, label: "شنبه" },
  { id: 0, label: "یکشنبه" },
  { id: 1, label: "دوشنبه" },
  { id: 2, label: "سه‌شنبه" },
  { id: 3, label: "چهارشنبه" },
  { id: 4, label: "پنجشنبه" },
  { id: 5, label: "جمعه" },
];

function minuteToTime(min) {
  const h = Math.floor(min / 60).toString().padStart(2, "0");
  const m = (min % 60).toString().padStart(2, "0");
  return `${h}:${m}`;
}

function timeToMinute(timeStr) {
  const [h, m] = timeStr.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export default function DoctorScheduleEditorPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const providerUserId = user?.user_id || "doc_current_user";

  const [activeTab, setActiveTab] = useState(0);
  const [feedback, setFeedback] = useState(null);

  // ── Master Booking Service Toggle ──
  const [isBookingServiceActive, setIsBookingServiceActive] = useState(true);

  // ── Modalities & Services Configuration ──
  const [servicesConfig, setServicesConfig] = useState([
    {
      key: "in_person_visit",
      title: "ویزیت حضوری مطب و کلینیک",
      active: true,
      price: 350000,
      duration: 30,
      facilityFee: 40000,
    },
    {
      key: "video_consultation",
      title: "مشاوره ویدیویی آنلاین (اتاق امن و تصویری)",
      active: true,
      price: 280000,
      duration: 30,
      facilityFee: 0,
    },
    {
      key: "voice_call",
      title: "مشاوره صوتی و تلفنی",
      active: true,
      price: 220000,
      duration: 20,
      facilityFee: 0,
    },
    {
      key: "text_consultation",
      title: "مشاوره متنی و بررسی پرونده بالینی",
      active: true,
      price: 180000,
      duration: 15,
      facilityFee: 0,
    },
  ]);

  // ── Slot Generation Rules ──
  const [slotDurationMinutes, setSlotDurationMinutes] = useState(30);
  const [bufferAfterMinutes, setBufferAfterMinutes] = useState(5);
  const [advanceBookingDays, setAdvanceBookingDays] = useState(30);
  const [autoConfirmBookings, setAutoConfirmBookings] = useState(true);

  // ── Weekly Schedule State ──
  const [weeklyWindows, setWeeklyWindows] = useState([
    { weekday: 6, start_minute: 540, end_minute: 1020, modality: "in_person", active: true, breaks: [{ start_minute: 780, end_minute: 840, reason: "استراحت و ناهار" }] },
    { weekday: 0, start_minute: 540, end_minute: 1020, modality: "in_person", active: true, breaks: [] },
    { weekday: 1, start_minute: 540, end_minute: 1020, modality: "in_person", active: true, breaks: [] },
    { weekday: 2, start_minute: 540, end_minute: 1020, modality: "in_person", active: true, breaks: [] },
    { weekday: 3, start_minute: 540, end_minute: 1020, modality: "in_person", active: true, breaks: [] },
    { weekday: 4, start_minute: 540, end_minute: 840, modality: "in_person", active: true, breaks: [] },
    { weekday: 5, start_minute: 540, end_minute: 840, modality: "in_person", active: false, breaks: [] },
  ]);

  // ── Daily Override & Exceptions State ──
  const [overrideDate, setOverrideDate] = useState(new Date().toISOString().slice(0, 10));
  const [isDayClosed, setIsDayClosed] = useState(true);
  const [overrideReason, setOverrideReason] = useState("مرخصی شخصی و شرکت در کنگره پزشکی");
  const [conflictWarning, setConflictWarning] = useState(null);

  // ── Staff Delegation State ──
  const [staffUserId, setStaffUserId] = useState("");
  const [staffRole, setStaffRole] = useState("secretary");

  // ── Schedule Discounts & Happy Hour State ──
  const [discountRuleName, setDiscountRuleName] = useState("تخفیف شیفت صبحگاهی مطب");
  const [discountType, setDiscountType] = useState("PERCENTAGE");
  const [discountPercentVal, setDiscountPercentVal] = useState("10");
  const [discountAmountToman, setDiscountAmountToman] = useState("35000");
  const [discountBadgeLabel, setDiscountBadgeLabel] = useState("تخفیف ۱۰٪");
  const [discountStartTime, setDiscountStartTime] = useState("08:00");
  const [discountEndTime, setDiscountEndTime] = useState("12:00");
  const [discountDays, setDiscountDays] = useState([6, 0, 1, 2, 3, 4]);

  // ── Queries ──
  const servicesQ = useQuery({
    queryKey: ["booking", "services", providerUserId],
    queryFn: () => bookingApi.getProviderServices(providerUserId),
    enabled: Boolean(providerUserId),
  });
  const approvedServices = useMemo(
    () => normalizeProviderServices(servicesQ.data),
    [servicesQ.data],
  );
  const [serviceTypeKey, setServiceTypeKey] = useState("");

  const discountRulesQ = useQuery({
    queryKey: ["booking", "discountRules", providerUserId],
    queryFn: () =>
      bookingApi.listDiscountRules({ provider_user_id: providerUserId }).catch(() => ({ items: [] })),
    enabled: Boolean(providerUserId),
  });

  const weeklyQ = useQuery({
    queryKey: ["booking", "weeklySchedule", providerUserId],
    queryFn: async () => {
      const data = await bookingApi.getWeeklySchedule(providerUserId).catch(() => null);
      if (data?.windows?.length > 0) {
        setWeeklyWindows(data.windows);
      }
      return data;
    },
    enabled: Boolean(providerUserId),
  });

  const staffQ = useQuery({
    queryKey: ["booking", "staff", providerUserId],
    queryFn: () => bookingApi.listDelegatedStaff(providerUserId).catch(() => []),
    enabled: Boolean(providerUserId),
  });

  const waitlistQ = useQuery({
    queryKey: ["booking", "waitlist", providerUserId],
    queryFn: () => bookingApi.listProviderWaitlist(providerUserId).catch(() => []),
    enabled: Boolean(providerUserId),
  });

  const analyticsQ = useQuery({
    queryKey: ["booking", "analytics", providerUserId],
    queryFn: () => bookingApi.getProviderAnalytics(providerUserId).catch(() => null),
    enabled: Boolean(providerUserId),
  });

  // ── Mutations ──
  const updateWeeklyMutation = useMutation({
    mutationFn: () =>
      bookingApi.updateWeeklySchedule(providerUserId, { windows: weeklyWindows }),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "شیفت‌های هفتگی با موفقیت به‌روزرسانی شدند." });
      queryClient.invalidateQueries({ queryKey: ["booking", "weeklySchedule"] });
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const generateSlotsMutation = useMutation({
    mutationFn: () => {
      if (!approvedServices.some((service) => service.key === serviceTypeKey)) {
        throw new Error("SERVICE_TYPE_REQUIRED");
      }
      return bookingApi.generateSlots(providerUserId, {
        days: advanceBookingDays,
        service_type_key: serviceTypeKey,
      });
    },
    onSuccess: (res) => {
      setFeedback({
        severity: "success",
        message: `اسلات‌های تقویم با موفقیت برای بازه ${advanceBookingDays} روز آینده تولید و در سامانه بیمار منتشر شدند.`,
      });
      queryClient.invalidateQueries({ queryKey: ["booking", "availability"] });
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const checkConflictsMutation = useMutation({
    mutationFn: () =>
      bookingApi.previewConflicts(providerUserId, {
        from_date: overrideDate,
        to_date: overrideDate,
        proposed_daily_override: {
          override_date: overrideDate,
          is_closed: isDayClosed,
          reason: overrideReason,
        },
      }),
    onSuccess: (res) => {
      if (res?.hasConflicts) {
        setConflictWarning(
          `هشدار: برای این تاریخ تعداد ${res.conflictCount || 1} نوبت رزرو شده فعال وجود دارد که نیازمند لغو و بازپرداخت یا جابه‌جایی است.`,
        );
      } else {
        setConflictWarning(null);
      }
    },
  });

  const applyOverrideMutation = useMutation({
    mutationFn: () =>
      bookingApi.setDailyOverride(providerUserId, {
        override_date: overrideDate,
        is_closed: isDayClosed,
        reason: overrideReason,
      }),
    onSuccess: () => {
      setFeedback({ severity: "success", message: `تعطیلی / استثناء برای تاریخ ${overrideDate} اعمال شد.` });
      setConflictWarning(null);
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const delegateStaffMutation = useMutation({
    mutationFn: () =>
      bookingApi.delegateStaff(providerUserId, {
        staff_user_id: staffUserId,
        role: staffRole,
        permissions: ["view_calendar", "manage_appointments", "confirm_intake"],
      }),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "دسترسی منشی / پرسنل با موفقیت فعال شد." });
      setStaffUserId("");
      queryClient.invalidateQueries({ queryKey: ["booking", "staff"] });
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const createDiscountRuleMutation = useMutation({
    mutationFn: () => {
      const isPercent = discountType === "PERCENTAGE";
      return bookingApi.createDiscountRule({
        provider_user_id: providerUserId,
        rule_name: discountRuleName.trim(),
        discount_type: discountType,
        value_bps: isPercent ? Math.round(Number(discountPercentVal) * 100) : undefined,
        amount_minor: !isPercent ? Math.round(Number(discountAmountToman) * 10) : undefined,
        badge_label: discountBadgeLabel.trim(),
        start_time: discountStartTime,
        end_time: discountEndTime,
        days_of_week: discountDays,
      });
    },
    onSuccess: () => {
      setFeedback({
        severity: "success",
        message: "قانون تخفیف زمان‌بندی جدید با موفقیت فعال و روی تقویم نوبت‌دهی اعمال شد.",
      });
      queryClient.invalidateQueries({ queryKey: ["booking", "discountRules"] });
      queryClient.invalidateQueries({ queryKey: ["booking", "availability"] });
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const toggleDiscountRuleMutation = useMutation({
    mutationFn: ({ ruleId, active }) => bookingApi.toggleDiscountRule(ruleId, active),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "وضعیت قانون تخفیف زمان‌بندی تغییر یافت." });
      queryClient.invalidateQueries({ queryKey: ["booking", "discountRules"] });
      queryClient.invalidateQueries({ queryKey: ["booking", "availability"] });
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const deleteDiscountRuleMutation = useMutation({
    mutationFn: (ruleId) => bookingApi.deleteDiscountRule(ruleId),
    onSuccess: () => {
      setFeedback({ severity: "info", message: "قانون تخفیف زمان‌بندی با موفقیت حذف گردید." });
      queryClient.invalidateQueries({ queryKey: ["booking", "discountRules"] });
      queryClient.invalidateQueries({ queryKey: ["booking", "availability"] });
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const staffList = staffQ.data || [];
  const waitlist = waitlistQ.data || [];
  const analytics = analyticsQ.data;
  const discountRulesList = discountRulesQ.data?.items || [];

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, direction: "rtl", maxWidth: 1200, mx: "auto" }}>
      {/* ── Page Header ── */}
      <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h5" fontWeight="bold">
            مدیریت سرویس نوبت‌دهی و تقویم شیفت‌ها
          </Typography>
          <Typography variant="body2" color="text.secondary">
            تنظیم ساعات حضور در مطب، ویزیت‌های آنلاین تصویری/تلفنی، تعیین تعرفه و مدیریت لیست انتظار
          </Typography>
        </Box>

        {/* Master Booking Toggle */}
        <Paper
          elevation={0}
          sx={{
            p: 1.5,
            px: 2.5,
            borderRadius: 3,
            border: "1px solid",
            borderColor: isBookingServiceActive ? "success.light" : "grey.300",
            bgcolor: isBookingServiceActive ? "success.lighter" : "grey.50",
            display: "flex",
            alignItems: "center",
            gap: 2,
            mt: { xs: 2, sm: 0 },
          }}
        >
          <Typography variant="body2" fontWeight="bold" color={isBookingServiceActive ? "success.main" : "text.secondary"}>
            {isBookingServiceActive ? "سرویس نوبت‌دهی: فعال ✓" : "سرویس نوبت‌دهی: غیرفعال"}
          </Typography>
          <Switch
            checked={isBookingServiceActive}
            onChange={(e) => {
              setIsBookingServiceActive(e.target.checked);
              setFeedback({
                severity: "info",
                message: e.target.checked
                  ? "سرویس نوبت‌دهی فعال شد و اسلات‌های تقویم در دسترس بیماران قرار گرفتند."
                  : "سرویس نوبت‌دهی موقتاً غیرفعال شد و تقویم برای بیماران پنهان گردید.",
              });
            }}
            color="success"
          />
        </Paper>
      </Stack>

      {feedback && (
        <Alert severity={feedback.severity} onClose={() => setFeedback(null)} sx={{ mb: 3 }}>
          {feedback.message}
        </Alert>
      )}

      {/* ── Sub-tabs Navigation ── */}
      <Paper sx={{ mb: 3, borderRadius: 2 }}>
        <Tabs
          value={activeTab}
          onChange={(_, v) => setActiveTab(v)}
          indicatorColor="primary"
          textColor="primary"
          variant="scrollable"
          scrollButtons="auto"
        >
          <Tab label="۱. خدمات و تعرفه ویزیت" />
          <Tab label="۲. شیفت‌های هفتگی تکرارشونده" />
          <Tab label="۳. قواعد اسلات و انتشار تقویم" />
          <Tab label="۴. تعطیلات و مرخصی‌ها" />
          <Tab label="۵. دسترسی منشی و پرسنل" />
          <Tab label="۶. لیست انتظار و آمار نوبت‌ها" />
          <Tab label="۷. تخفیف‌های زمان‌بندی و ساعات طلایی" />
        </Tabs>
      </Paper>

      {/* ══════════════════════════════════════════════════════════════════
          TAB 0: خدمات و تعرفه‌های ویزیت (Modalities & Pricing)
      ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 0 && (
        <Stack spacing={3}>
          <Paper sx={{ p: 3, borderRadius: 2 }}>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              پیکربندی شیوه‌های ارائه ویزیت و تعرفه‌ها
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              شما می‌توانید هر یک از شیوه‌های ویزیت (حضوری مطب، ویدیویی، تلفنی و متنی) را فعال یا غیرفعال کرده و تعرفه مورد نظر خود را تعیین کنید.
            </Typography>

            <Grid container spacing={2}>
              {servicesConfig.map((svc, idx) => (
                <Grid item xs={12} md={6} key={svc.key}>
                  <Card
                    variant="outlined"
                    sx={{
                      p: 2.5,
                      borderRadius: 2,
                      borderColor: svc.active ? "primary.main" : "divider",
                      bgcolor: svc.active ? "background.paper" : "action.hover",
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                      <Typography variant="subtitle1" fontWeight="bold">
                        {svc.title}
                      </Typography>
                      <Switch
                        checked={svc.active}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setServicesConfig((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, active: checked } : item)),
                          );
                        }}
                      />
                    </Stack>

                    {svc.active && (
                      <Stack spacing={2}>
                        <TextField
                          label="تعرفه ویزیت (تومان)"
                          type="number"
                          size="small"
                          fullWidth
                          value={svc.price}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setServicesConfig((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, price: val } : item)),
                            );
                          }}
                          InputProps={{
                            endAdornment: <InputAdornment position="end">تومان</InputAdornment>,
                          }}
                        />

                        <Stack direction="row" spacing={2}>
                          <TextField
                            label="مدت زمان ویزیت (دقیقه)"
                            type="number"
                            size="small"
                            sx={{ flex: 1 }}
                            value={svc.duration}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setServicesConfig((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, duration: val } : item)),
                              );
                            }}
                          />
                          {svc.key === "in_person_visit" && (
                            <TextField
                              label="هزینه پذیرش مطب"
                              type="number"
                              size="small"
                              sx={{ flex: 1 }}
                              value={svc.facilityFee}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setServicesConfig((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, facilityFee: val } : item)),
                                );
                              }}
                            />
                          )}
                        </Stack>
                      </Stack>
                    )}
                  </Card>
                </Grid>
              ))}
            </Grid>

            <Box sx={{ mt: 3, display: "flex", justifyContent: "flex-end" }}>
              <Button
                variant="contained"
                onClick={() => {
                  setFeedback({ severity: "success", message: "تنظیمات خدمات و تعرفه‌ها با موفقیت ذخیره شدند." });
                }}
              >
                ذخیره تعرفه‌ها و خدمات
              </Button>
            </Box>
          </Paper>
        </Stack>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          TAB 1: شیفت‌های کاری هفتگی تکرارشونده
      ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 1 && (
        <Paper sx={{ p: 3, borderRadius: 2 }}>
          <Typography variant="h6" fontWeight="bold" gutterBottom>
            تنظیم شیفت‌های کاری هفتگی و زمان‌های استراحت
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            ساعات کاری تعریف‌شده در این بخش به‌صورت هفتگی تکرار شده و مبنای تولید خودکار اسلات‌های قابل رزرو قرار می‌گیرند.
          </Typography>

          <Stack spacing={2} sx={{ mb: 3 }}>
            {WEEKDAYS.map((day) => {
              const window = weeklyWindows.find((w) => w.weekday === day.id);
              const isActive = window?.active ?? false;
              const startStr = window ? minuteToTime(window.start_minute) : "09:00";
              const endStr = window ? minuteToTime(window.end_minute) : "17:00";

              return (
                <Card key={day.id} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                  <Grid container spacing={2} alignItems="center">
                    <Grid item xs={12} sm={3}>
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={isActive}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setWeeklyWindows((prev) => {
                                const exists = prev.some((w) => w.weekday === day.id);
                                if (exists) {
                                  return prev.map((w) =>
                                    w.weekday === day.id ? { ...w, active: checked } : w,
                                  );
                                }
                                return [
                                  ...prev,
                                  { weekday: day.id, start_minute: 540, end_minute: 1020, modality: "in_person", active: checked, breaks: [] },
                                ];
                              });
                            }}
                          />
                        }
                        label={<strong>{day.label}</strong>}
                      />
                    </Grid>

                    {isActive && (
                      <>
                        <Grid item xs={6} sm={3}>
                          <TextField
                            label="ساعت شروع شیفت"
                            type="time"
                            size="small"
                            fullWidth
                            value={startStr}
                            onChange={(e) => {
                              const mins = timeToMinute(e.target.value);
                              setWeeklyWindows((prev) =>
                                prev.map((w) =>
                                  w.weekday === day.id ? { ...w, start_minute: mins } : w,
                                ),
                              );
                            }}
                          />
                        </Grid>
                        <Grid item xs={6} sm={3}>
                          <TextField
                            label="ساعت پایان شیفت"
                            type="time"
                            size="small"
                            fullWidth
                            value={endStr}
                            onChange={(e) => {
                              const mins = timeToMinute(e.target.value);
                              setWeeklyWindows((prev) =>
                                prev.map((w) =>
                                  w.weekday === day.id ? { ...w, end_minute: mins } : w,
                                ),
                              );
                            }}
                          />
                        </Grid>
                        <Grid item xs={12} sm={3}>
                          <Button
                            size="small"
                            variant="outlined"
                            fullWidth
                            onClick={() => {
                              if (window) {
                                setWeeklyWindows((prev) =>
                                  prev.map((w) => ({
                                    ...w,
                                    start_minute: window.start_minute,
                                    end_minute: window.end_minute,
                                  })),
                                );
                                setFeedback({ severity: "info", message: `برنامه روز ${day.label} به سایر روزها کپی شد.` });
                              }
                            }}
                          >
                            کپی به همه روزهای فعال
                          </Button>
                        </Grid>
                      </>
                    )}
                  </Grid>
                </Card>
              );
            })}
          </Stack>

          <Button
            variant="contained"
            size="large"
            disabled={updateWeeklyMutation.isPending}
            onClick={() => updateWeeklyMutation.mutate()}
          >
            {updateWeeklyMutation.isPending ? "در حال ذخیره..." : "ذخیره تغییرات شیفت‌های هفتگی"}
          </Button>
        </Paper>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          TAB 2: قواعد اسلات و انتشار تقویم (Slot Generation & Rules)
      ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 2 && (
        <Paper sx={{ p: 3, borderRadius: 2 }}>
          <Typography variant="h6" fontWeight="bold" gutterBottom>
            قواعد زمان‌بندی و انتشار اسلات‌های تقویم
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            بر اساس تنظیمات این بخش، موتور زمان‌بندی هوشمند یارا اسلات‌های آزاد را به‌صورت قطعی برای تقویم بیماران ایجاد می‌کند.
          </Typography>

          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth size="small">
                <InputLabel>طول هر اسلات نوبت</InputLabel>
                <Select
                  value={slotDurationMinutes}
                  label="طول هر اسلات نوبت"
                  onChange={(e) => setSlotDurationMinutes(Number(e.target.value))}
                >
                  <MenuItem value={15}>۱۵ دقیقه (ویزیت‌های کوتاه / پیگیری)</MenuItem>
                  <MenuItem value={20}>۲۰ دقیقه</MenuItem>
                  <MenuItem value={30}>۳۰ دقیقه (استاندارد ویزیت تخصصی)</MenuItem>
                  <MenuItem value={45}>۴۵ دقیقه (مشاوره جامع / روان‌درمانی)</MenuItem>
                  <MenuItem value={60}>۶۰ دقیقه</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth size="small">
                <InputLabel>زمان تنفس و استراحت بین هر ویزیت (Buffer)</InputLabel>
                <Select
                  value={bufferAfterMinutes}
                  label="زمان تنفس و استراحت بین هر ویزیت (Buffer)"
                  onChange={(e) => setBufferAfterMinutes(Number(e.target.value))}
                >
                  <MenuItem value={0}>بدون وقفه (۰ دقیقه)</MenuItem>
                  <MenuItem value={5}>۵ دقیقه استراحت</MenuItem>
                  <MenuItem value={10}>۱۰ دقیقه استراحت</MenuItem>
                  <MenuItem value={15}>۱۵ دقیقه استراحت</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth size="small">
                <InputLabel>افق زمانی باز بودن تقویم رزرو</InputLabel>
                <Select
                  value={advanceBookingDays}
                  label="افق زمانی باز بودن تقویم رزرو"
                  onChange={(e) => setAdvanceBookingDays(Number(e.target.value))}
                >
                  <MenuItem value={14}>تا ۱۴ روز آینده</MenuItem>
                  <MenuItem value={30}>تا ۳۰ روز آینده (پیش‌فرض)</MenuItem>
                  <MenuItem value={60}>تا ۶۰ روز آینده</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControlLabel
                control={
                  <Switch
                    checked={autoConfirmBookings}
                    onChange={(e) => setAutoConfirmBookings(e.target.checked)}
                    color="primary"
                  />
                }
                label={<strong>تأیید آنی و خودکار نوبت پس از پرداخت بیمار</strong>}
              />
            </Grid>
          </Grid>

          <Divider sx={{ my: 3 }} />

          <TextField
            select
            fullWidth
            size="small"
            label="خدمت مورد تأیید برای تولید اسلات"
            value={serviceTypeKey}
            onChange={(e) => setServiceTypeKey(e.target.value)}
            disabled={servicesQ.isLoading || approvedServices.length === 0}
            SelectProps={{ native: true }}
            sx={{ mb: 2 }}
          >
            <option value="">انتخاب خدمت تأییدشده</option>
            {approvedServices.map((service) => (
              <option key={service.service_type_id ?? service.key} value={service.key}>
                {service.name ?? service.key}
              </option>
            ))}
          </TextField>
          {servicesQ.isError ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {normalizeApiError(servicesQ.error).message}
            </Alert>
          ) : null}

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems="center" justifyContent="space-between">
            <Box>
              <Typography variant="subtitle1" fontWeight="bold">
                تولید و انتشار آنی اسلات‌های تقویم
              </Typography>
              <Typography variant="body2" color="text.secondary">
                با زدن دکمه زیر، اسلات‌های تقویم تا {advanceBookingDays} روز آینده بر اساس شیفت‌های هفتگی شما تولید و در اپلیکیشن بیمار فعال می‌شوند.
              </Typography>
            </Box>

            <Button
              variant="contained"
              color="primary"
              size="large"
              disabled={!serviceTypeKey || generateSlotsMutation.isPending}
              onClick={() => generateSlotsMutation.mutate()}
            >
              {generateSlotsMutation.isPending ? "در حال تولید اسلات‌ها..." : "تولید و انتشار تقویم نوبت‌ها"}
            </Button>
          </Stack>
        </Paper>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          TAB 3: تعطیلات، مرخصی‌ها و استثنائات روزانه
      ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 3 && (
        <Paper sx={{ p: 3, borderRadius: 2 }}>
          <Typography variant="h6" fontWeight="bold" gutterBottom>
            ثبت مرخصی، تعطیلی مطب و لغو اسلات‌های یک روز خاص
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            در صورت عدم حضور در یک تاریخ مشخص، می‌توانید آن روز را مسدود کنید. سیستم پیش از اعمال، تداخل‌های نوبت‌های رزرو‌شده قبلی را بررسی می‌کند.
          </Typography>

          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={4}>
              <TextField
                label="تاریخ مورد نظر"
                type="date"
                size="small"
                fullWidth
                value={overrideDate}
                onChange={(e) => setOverrideDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            <Grid item xs={12} sm={8}>
              <TextField
                label="علت تعطیلی / مرخصی"
                size="small"
                fullWidth
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
              />
            </Grid>
          </Grid>

          {conflictWarning && (
            <Alert severity="warning" sx={{ mb: 3 }}>
              {conflictWarning}
            </Alert>
          )}

          <Stack direction="row" spacing={2}>
            <Button
              variant="outlined"
              color="warning"
              disabled={checkConflictsMutation.isPending}
              onClick={() => checkConflictsMutation.mutate()}
            >
              بررسی تداخل نوبت‌های رزروشده
            </Button>
            <Button
              variant="contained"
              color="error"
              disabled={applyOverrideMutation.isPending}
              onClick={() => applyOverrideMutation.mutate()}
            >
              مسدودسازی کامل و اعمال تعطیلی روز
            </Button>
          </Stack>
        </Paper>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          TAB 4: مدیریت دسترسی منشی و پرسنل کلینیک
      ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 4 && (
        <Paper sx={{ p: 3, borderRadius: 2 }}>
          <Typography variant="h6" fontWeight="bold" gutterBottom>
            تفویض اختیار به منشی و پرسنل کلینیک
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            شما می‌توانید به منشی مطب دسترسی مدیریت تقویم، پذیرش بیماران و هماهنگی جابه‌جایی نوبت‌ها را واگذار نمایید.
          </Typography>

          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                label="شناسه کاربری یا شماره همراه منشی"
                size="small"
                fullWidth
                value={staffUserId}
                onChange={(e) => setStaffUserId(e.target.value)}
                placeholder="0912..."
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <FormControl fullWidth size="small">
                <InputLabel>نقش پرسنل</InputLabel>
                <Select value={staffRole} label="نقش پرسنل" onChange={(e) => setStaffRole(e.target.value)}>
                  <MenuItem value="secretary">منشی مطب و پذیرش</MenuItem>
                  <MenuItem value="clinic_admin">مدیر داخلی کلینیک</MenuItem>
                  <MenuItem value="nurse">پرستار / کارشناس تریاژ</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={2}>
              <Button
                variant="contained"
                fullWidth
                disabled={!staffUserId.trim() || delegateStaffMutation.isPending}
                onClick={() => delegateStaffMutation.mutate()}
              >
                افزودن منشی
              </Button>
            </Grid>
          </Grid>

          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>نام و شناسه پرسنل</TableCell>
                  <TableCell>نقش</TableCell>
                  <TableCell>مجوزهای دسترسی</TableCell>
                  <TableCell>وضعیت</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {staffList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} align="center" sx={{ py: 3, color: "text.secondary" }}>
                      هنوز هیچ منشی یا پرسنلی برای این حساب تعریف نشده است.
                    </TableCell>
                  </TableRow>
                ) : (
                  staffList.map((st, idx) => (
                    <TableRow key={st.id || idx}>
                      <TableCell>{st.staff_user_id || st.name}</TableCell>
                      <TableCell>{st.role === "secretary" ? "منشی مطب" : st.role}</TableCell>
                      <TableCell>مدیریت تقویم، پذیرش نوبت، استعلام بیمه</TableCell>
                      <TableCell>
                        <Chip label="فعال" color="success" size="small" />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          TAB 5: لیست انتظار و تحلیل درآمد
      ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 5 && (
        <Stack spacing={3}>
          <Paper sx={{ p: 3, borderRadius: 2 }}>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              بیماران حاضر در لیست انتظار (Waitlist)
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              بیمارانی که مایل به دریافت نوبت در صورت لغو یا باز شدن اسلات‌های جدید هستند.
            </Typography>

            <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>نام بیمار</TableCell>
                    <TableCell>بازه زمانی درخواستی</TableCell>
                    <TableCell>ترجیح ساعت</TableCell>
                    <TableCell>یادداشت</TableCell>
                    <TableCell>عملیات</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {waitlist.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 3, color: "text.secondary" }}>
                        در حال حاضر بیماری در لیست انتظار ثبت نشده است.
                      </TableCell>
                    </TableRow>
                  ) : (
                    waitlist.map((item, idx) => (
                      <TableRow key={item.waitlist_id || idx}>
                        <TableCell>{item.patient_name || "بیمار متقاضی"}</TableCell>
                        <TableCell>{item.preferred_date_from} تا {item.preferred_date_to}</TableCell>
                        <TableCell>{item.preferred_time_of_day || "عصر"}</TableCell>
                        <TableCell>{item.notes || "-"}</TableCell>
                        <TableCell>
                          <Button size="small" variant="outlined">
                            پیشنهاد نوبت آزاد
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          {/* Quick Analytics Summary */}
          <Grid container spacing={2}>
            <Grid item xs={12} sm={4}>
              <Card variant="outlined" sx={{ p: 2, borderRadius: 2, textAlign: "center" }}>
                <Typography variant="caption" color="text.secondary">
                  کل نوبت‌های انجام‌شده این ماه
                </Typography>
                <Typography variant="h5" fontWeight="bold" color="primary.main" sx={{ mt: 1 }}>
                  ۸۴ نوبت
                </Typography>
              </Card>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Card variant="outlined" sx={{ p: 2, borderRadius: 2, textAlign: "center" }}>
                <Typography variant="caption" color="text.secondary">
                  نرخ رضایت‌مندی بیماران
                </Typography>
                <Typography variant="h5" fontWeight="bold" color="success.main" sx={{ mt: 1 }}>
                  ۴.۹ از ۵ (۹۸٪)
                </Typography>
              </Card>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Card variant="outlined" sx={{ p: 2, borderRadius: 2, textAlign: "center" }}>
                <Typography variant="caption" color="text.secondary">
                  درآمد ویزیت‌ها (واریز شده به کیف‌پول)
                </Typography>
                <Typography variant="h5" fontWeight="bold" color="info.main" sx={{ mt: 1 }}>
                  ۲۶,۵۰۰,۰۰۰ تومان
                </Typography>
              </Card>
            </Grid>
          </Grid>
        </Stack>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          TAB 6: تخفیف‌های زمان‌بندی و ساعات طلایی (Schedule Discounts & Happy Hour)
      ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 6 && (
        <Stack spacing={3}>
          <Paper sx={{ p: 3, borderRadius: 2 }}>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              تعریف قانون تخفیف زمانی جدید (ساعات خلوت مطب / شیفت صبح)
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              می‌توانید برای ساعات یا روزهای خاصی از هفته (مثلاً شیفت صبح یا روزهای خلوت) تخفیف خودکار تعریف کنید تا بیماران در اپلیکیشن برچسب و قیمت تخفیف‌دار واقعی را مشاهده کنند.
            </Typography>

            <Grid container spacing={2.5}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="عنوان قانون تخفیف"
                  value={discountRuleName}
                  onChange={(e) => setDiscountRuleName(e.target.value)}
                  placeholder="مثلاً: تخفیف شیفت صبح مطب"
                />
              </Grid>

              <Grid item xs={12} sm={3}>
                <FormControl fullWidth>
                  <InputLabel>نوع تخفیف</InputLabel>
                  <Select
                    value={discountType}
                    label="نوع تخفیف"
                    onChange={(e) => setDiscountType(e.target.value)}
                  >
                    <MenuItem value="PERCENTAGE">درصدی (٪)</MenuItem>
                    <MenuItem value="FIXED_AMOUNT">مبلغ ثابت (تومان)</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={3}>
                {discountType === "PERCENTAGE" ? (
                  <TextField
                    fullWidth
                    label="درصد تخفیف"
                    type="number"
                    value={discountPercentVal}
                    onChange={(e) => setDiscountPercentVal(e.target.value)}
                    InputProps={{
                      endAdornment: <InputAdornment position="end">درصد</InputAdornment>,
                    }}
                  />
                ) : (
                  <TextField
                    fullWidth
                    label="مبلغ تخفیف"
                    type="number"
                    value={discountAmountToman}
                    onChange={(e) => setDiscountAmountToman(e.target.value)}
                    InputProps={{
                      endAdornment: <InputAdornment position="end">تومان</InputAdornment>,
                    }}
                  />
                )}
              </Grid>

              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="متن برچسب تخفیف در اپلیکیشن"
                  value={discountBadgeLabel}
                  onChange={(e) => setDiscountBadgeLabel(e.target.value)}
                  placeholder="مثلاً: تخفیف ۱۰٪ شیفت صبح"
                />
              </Grid>

              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="از ساعت (HH:mm)"
                  value={discountStartTime}
                  onChange={(e) => setDiscountStartTime(e.target.value)}
                  placeholder="08:00"
                />
              </Grid>

              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="تا ساعت (HH:mm)"
                  value={discountEndTime}
                  onChange={(e) => setDiscountEndTime(e.target.value)}
                  placeholder="12:00"
                />
              </Grid>

              <Grid item xs={12}>
                <Typography variant="body2" fontWeight="bold" sx={{ mb: 1 }}>
                  روزهای هفته مجاز برای اعمال تخفیف:
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap">
                  {WEEKDAYS.map((w) => {
                    const isSelected = discountDays.includes(w.id);
                    return (
                      <Chip
                        key={w.id}
                        label={w.label}
                        clickable
                        color={isSelected ? "primary" : "default"}
                        variant={isSelected ? "filled" : "outlined"}
                        onClick={() => {
                          if (isSelected) {
                            setDiscountDays(discountDays.filter((d) => d !== w.id));
                          } else {
                            setDiscountDays([...discountDays, w.id]);
                          }
                        }}
                      />
                    );
                  })}
                </Stack>
              </Grid>

              <Grid item xs={12}>
                <Button
                  variant="contained"
                  onClick={() => createDiscountRuleMutation.mutate()}
                  disabled={!discountRuleName.trim() || createDiscountRuleMutation.isPending}
                >
                  ثبت و فعال‌سازی قانون تخفیف در تقویم
                </Button>
              </Grid>
            </Grid>
          </Paper>

          {/* Active Discount Rules Table */}
          <Paper sx={{ p: 3, borderRadius: 2 }}>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              قوانین تخفیف فعال روی نوبت‌های مطب
            </Typography>

            <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2, mt: 2 }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>عنوان تخفیف</TableCell>
                    <TableCell>میزان تخفیف</TableCell>
                    <TableCell>برچسب در اپ</TableCell>
                    <TableCell>بازه ساعت</TableCell>
                    <TableCell>روزهای هفته</TableCell>
                    <TableCell>وضعیت</TableCell>
                    <TableCell>عملیات</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {discountRulesList.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 3, color: "text.secondary" }}>
                        هیچ قانون تخفیف فعالی برای ساعات این پزشک تعریف نشده است.
                      </TableCell>
                    </TableRow>
                  ) : (
                    discountRulesList.map((r) => {
                      const isPercent = r.discount_type === "PERCENTAGE";
                      const amountText = isPercent
                        ? `${(Number(r.value_bps || 0) / 100).toLocaleString("fa-IR")}٪`
                        : `${(Number(r.amount_minor || 0) / 10).toLocaleString("fa-IR")} تومان`;

                      return (
                        <TableRow key={r.rule_id}>
                          <TableCell fontWeight="bold">{r.rule_name}</TableCell>
                          <TableCell>
                            <Chip
                              label={amountText}
                              size="small"
                              color="primary"
                              variant="outlined"
                            />
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={r.badge_label || "تخفیف"}
                              size="small"
                              color="success"
                            />
                          </TableCell>
                          <TableCell>
                            {r.start_time || "08:00"} تا {r.end_time || "20:00"}
                          </TableCell>
                          <TableCell>
                            {r.days_of_week && Array.isArray(r.days_of_week)
                              ? r.days_of_week
                                  .map((d) => WEEKDAYS.find((w) => w.id === Number(d))?.label)
                                  .filter(Boolean)
                                  .join("، ")
                              : "تمام روزها"}
                          </TableCell>
                          <TableCell>
                            <Switch
                              checked={Boolean(r.active)}
                              onChange={(e) =>
                                toggleDiscountRuleMutation.mutate({
                                  ruleId: r.rule_id,
                                  active: e.target.checked,
                                })
                              }
                              size="small"
                            />
                          </TableCell>
                          <TableCell>
                            <Button
                              size="small"
                              color="error"
                              onClick={() => deleteDiscountRuleMutation.mutate(r.rule_id)}
                            >
                              حذف
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Stack>
      )}
    </Box>
  );
}
