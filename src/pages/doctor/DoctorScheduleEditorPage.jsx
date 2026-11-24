import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Divider,
  FormControl,
  FormControlLabel,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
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
  const providerUserId = user?.user_id || "";

  const [activeTab, setActiveTab] = useState(0);
  const [feedback, setFeedback] = useState(null);

  // Weekly Schedule State
  const [weeklyWindows, setWeeklyWindows] = useState([
    { weekday: 6, start_minute: 540, end_minute: 1020, modality: "in_person", active: true, breaks: [{ start_minute: 780, end_minute: 840, reason: "ناهار و استراحت" }] },
    { weekday: 0, start_minute: 540, end_minute: 1020, modality: "in_person", active: true, breaks: [] },
    { weekday: 1, start_minute: 540, end_minute: 1020, modality: "in_person", active: true, breaks: [] },
    { weekday: 2, start_minute: 540, end_minute: 1020, modality: "in_person", active: true, breaks: [] },
    { weekday: 3, start_minute: 540, end_minute: 1020, modality: "in_person", active: true, breaks: [] },
  ]);

  // Daily Override State
  const [overrideDate, setOverrideDate] = useState(new Date().toISOString().slice(0, 10));
  const [isDayClosed, setIsDayClosed] = useState(false);
  const [overrideReason, setOverrideReason] = useState("");
  const [overrideStart, setOverrideStart] = useState("09:00");
  const [overrideEnd, setOverrideEnd] = useState("17:00");
  const [conflictWarning, setConflictWarning] = useState(null);

  // Staff Delegation State
  const [staffUserId, setStaffUserId] = useState("");
  const [staffRole, setStaffRole] = useState("secretary");
  const [staffPerms, setStaffPerms] = useState(["view_calendar", "manage_appointments"]);

  // Queries
  const weeklyQ = useQuery({
    queryKey: ["booking", "weeklySchedule", providerUserId],
    queryFn: async () => {
      const data = await bookingApi.getWeeklySchedule(providerUserId);
      if (data?.windows?.length > 0) {
        setWeeklyWindows(data.windows);
      }
      return data;
    },
    enabled: Boolean(providerUserId),
  });

  const staffQ = useQuery({
    queryKey: ["booking", "staff", providerUserId],
    queryFn: () => bookingApi.listDelegatedStaff(providerUserId),
    enabled: Boolean(providerUserId),
  });

  const waitlistQ = useQuery({
    queryKey: ["booking", "waitlist", providerUserId],
    queryFn: () => bookingApi.listProviderWaitlist(providerUserId),
    enabled: Boolean(providerUserId),
  });

  const analyticsQ = useQuery({
    queryKey: ["booking", "analytics", providerUserId],
    queryFn: () => bookingApi.getProviderAnalytics(providerUserId),
    enabled: Boolean(providerUserId),
  });

  // Mutations
  const updateWeeklyMutation = useMutation({
    mutationFn: () =>
      bookingApi.updateWeeklySchedule(providerUserId, { windows: weeklyWindows }),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "برنامه هفتگی با موفقیت به‌روزرسانی شد." });
      queryClient.invalidateQueries({ queryKey: ["booking", "weeklySchedule"] });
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
          `هشدار تعارض: تعداد ${res.conflictCount} نوبت فعال در این روز ثبت شده است! اعمال این تغییر برنامه نیازمند مدیریت نوبت‌های موجود است.`,
        );
      } else {
        setConflictWarning(null);
      }
    },
  });

  const saveOverrideMutation = useMutation({
    mutationFn: () =>
      bookingApi.setDailyOverride(providerUserId, {
        override_date: overrideDate,
        is_closed: isDayClosed,
        reason: overrideReason,
        shifts: isDayClosed ? [] : [{ start_minute: timeToMinute(overrideStart), end_minute: timeToMinute(overrideEnd) }],
      }),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "برنامه روزانه و استثنا با موفقیت ذخیره شد." });
      setConflictWarning(null);
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const delegateStaffMutation = useMutation({
    mutationFn: () =>
      bookingApi.delegateStaff(providerUserId, {
        staff_user_id: staffUserId,
        role: staffRole,
        permissions: staffPerms,
      }),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "دسترسی منشی با موفقیت اعطا شد." });
      queryClient.invalidateQueries({ queryKey: ["booking", "staff"] });
      setStaffUserId("");
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const generateSlotsMutation = useMutation({
    mutationFn: () =>
      bookingApi.generateSlots(providerUserId, { days: 14, service_type_key: "text_consultation" }),
    onSuccess: (res) => {
      setFeedback({ severity: "success", message: `تعداد ${res?.generated ?? 0} اسلات بر اساس برنامه جدید تولید شد.` });
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        مدیریت پیشرفته برنامه کاری و ظرفیت پزشک
      </Typography>

      {feedback && (
        <Alert severity={feedback.severity} onClose={() => setFeedback(null)} sx={{ mb: 2 }}>
          {feedback.message}
        </Alert>
      )}

      <Paper sx={{ mb: 3 }}>
        <Tabs
          value={activeTab}
          onChange={(_, v) => setActiveTab(v)}
          indicatorColor="primary"
          textColor="primary"
          variant="scrollable"
        >
          <Tab label="برنامه هفتگی تکرارشونده" />
          <Tab label="برنامه روزانه و تعطیلات" />
          <Tab label="مدیریت دسترسی منشی‌ها" />
          <Tab label="لیست انتظار (Waitlist)" />
          <Tab label="گزارش‌ها و آمار نوبت‌ها" />
        </Tabs>
      </Paper>

      {/* Tab 0: Weekly Recurring Schedule */}
      {activeTab === 0 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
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
                <Card key={day.id} variant="outlined" sx={{ p: 2 }}>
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
                            label="ساعت شروع"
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
                            label="ساعت پایان"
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
                            onClick={() => {
                              // Copy this day schedule to all active weekdays
                              if (window) {
                                setWeeklyWindows((prev) =>
                                  prev.map((w) => ({
                                    ...w,
                                    start_minute: window.start_minute,
                                    end_minute: window.end_minute,
                                    breaks: window.breaks,
                                  })),
                                );
                                setFeedback({ severity: "info", message: `برنامه روز ${day.label} به سایر روزها کپی شد.` });
                              }
                            }}
                          >
                            کپی به سایر روزها
                          </Button>
                        </Grid>
                      </>
                    )}
                  </Grid>
                </Card>
              );
            })}
          </Stack>

          <Stack direction="row" spacing={2}>
            <Button
              variant="contained"
              color="primary"
              onClick={() => updateWeeklyMutation.mutate()}
              disabled={updateWeeklyMutation.isPending}
            >
              ذخیره برنامه هفتگی
            </Button>
            <Button
              variant="outlined"
              color="secondary"
              onClick={() => generateSlotsMutation.mutate()}
              disabled={generateSlotsMutation.isPending}
            >
              تولید اسلات‌های ۱۴ روز آینده
            </Button>
          </Stack>
        </Paper>
      )}

      {/* Tab 1: Daily Overrides & Leaves */}
      {activeTab === 1 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            برنامه مستقل روزانه، شیفت فوق‌العاده و ثبت مرخصی/تعطیلی
          </Typography>

          {conflictWarning && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              {conflictWarning}
            </Alert>
          )}

          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={4}>
              <TextField
                type="date"
                label="تاریخ مورد نظر"
                fullWidth
                size="small"
                value={overrideDate}
                onChange={(e) => {
                  setOverrideDate(e.target.value);
                  setConflictWarning(null);
                }}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            <Grid item xs={12} sm={4}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={isDayClosed}
                    onChange={(e) => {
                      setIsDayClosed(e.target.checked);
                      checkConflictsMutation.mutate();
                    }}
                  />
                }
                label="بستن کامل روز (مرخصی / تعطیل)"
              />
            </Grid>

            {!isDayClosed && (
              <>
                <Grid item xs={6} sm={2}>
                  <TextField
                    type="time"
                    label="ساعت شروع شیفت"
                    size="small"
                    fullWidth
                    value={overrideStart}
                    onChange={(e) => setOverrideStart(e.target.value)}
                  />
                </Grid>
                <Grid item xs={6} sm={2}>
                  <TextField
                    type="time"
                    label="ساعت پایان شیفت"
                    size="small"
                    fullWidth
                    value={overrideEnd}
                    onChange={(e) => setOverrideEnd(e.target.value)}
                  />
                </Grid>
              </>
            )}

            <Grid item xs={12}>
              <TextField
                label="علت یا توضیحات تغییر برنامه"
                fullWidth
                size="small"
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="مثلاً: شیفت فوق‌العاده عصر / مرخصی ساعتی"
              />
            </Grid>
          </Grid>

          <Stack direction="row" spacing={2}>
            <Button
              variant="outlined"
              onClick={() => checkConflictsMutation.mutate()}
            >
              بررسی تعارض با نوبت‌های قبلی
            </Button>
            <Button
              variant="contained"
              color="primary"
              onClick={() => saveOverrideMutation.mutate()}
              disabled={saveOverrideMutation.isPending}
            >
              ثبت برنامه مستقل این روز
            </Button>
          </Stack>
        </Paper>
      )}

      {/* Tab 2: Staff & Secretary Delegation */}
      {activeTab === 2 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            مدیریت دسترسی منشی و پرسنل پذیرش
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            با اعطای دسترسی، منشی می‌تواند تقویم شما را مشاهده و از طرف شما نوبت ثبت یا جابه‌جا کند.
          </Typography>

          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={5}>
              <TextField
                label="شناسه کاربری منشی (UUID)"
                fullWidth
                size="small"
                value={staffUserId}
                onChange={(e) => setStaffUserId(e.target.value)}
                placeholder="10000000-0000-0000-0000-000000000002"
              />
            </Grid>
            <Grid item xs={12} sm={3}>
              <FormControl fullWidth size="small">
                <InputLabel>نقش</InputLabel>
                <Select value={staffRole} label="نقش" onChange={(e) => setStaffRole(e.target.value)}>
                  <MenuItem value="secretary">منشی مطب</MenuItem>
                  <MenuItem value="assistant">دستیار پزشک</MenuItem>
                  <MenuItem value="clinic_manager">مدیر کلینیک</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Button
                variant="contained"
                onClick={() => delegateStaffMutation.mutate()}
                disabled={!staffUserId || delegateStaffMutation.isPending}
              >
                اعطای مجوز دسترسی
              </Button>
            </Grid>
          </Grid>

          <Typography variant="subtitle1" fontWeight={700} gutterBottom>
            لیست پرسنل دارای دسترسی فعال
          </Typography>
          <TableContainer component={Paper} variant="outlined">
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>شناسه پرسنل</TableCell>
                  <TableCell>ایمیل / تماس</TableCell>
                  <TableCell>نقش</TableCell>
                  <TableCell>سطح دسترسی‌ها</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(staffQ.data ?? []).map((s) => (
                  <TableRow key={s.delegation_id}>
                    <TableCell>{s.staff_user_id?.slice(0, 8)}</TableCell>
                    <TableCell>{s.email || s.phone || "—"}</TableCell>
                    <TableCell>{s.role}</TableCell>
                    <TableCell>{Array.isArray(s.permissions) ? s.permissions.join("، ") : "کامل"}</TableCell>
                  </TableRow>
                ))}
                {(staffQ.data ?? []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4}>هنوز منشی یا دستیاری متصل نشده است.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {/* Tab 3: Waitlist */}
      {activeTab === 3 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            لیست انتظار بیماران (Waitlist Pipeline)
          </Typography>
          <TableContainer component={Paper} variant="outlined">
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>شناسه بیمار</TableCell>
                  <TableCell>بازه تاریخ مورد نظر</TableCell>
                  <TableCell>زمان ترجیحی</TableCell>
                  <TableCell>وضعیت</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(waitlistQ.data ?? []).map((w) => (
                  <TableRow key={w.waitlist_id}>
                    <TableCell>{w.patient_user_id?.slice(0, 8)}</TableCell>
                    <TableCell>{w.preferred_date_from} الی {w.preferred_date_to}</TableCell>
                    <TableCell>{w.preferred_time_of_day}</TableCell>
                    <TableCell>{w.status}</TableCell>
                  </TableRow>
                ))}
                {(waitlistQ.data ?? []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4}>در حال حاضر بیماری در لیست انتظار نیست.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {/* Tab 4: Analytics */}
      {activeTab === 4 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            شاخص‌های کلیدی عملکرد و آمار رزروها
          </Typography>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={6} sm={3}>
              <Card variant="outlined" sx={{ p: 2, textAlign: "center" }}>
                <Typography color="text.secondary">نوبت‌های امروز</Typography>
                <Typography variant="h4" fontWeight={700} color="primary.main">
                  {analyticsQ.data?.today_count ?? 0}
                </Typography>
              </Card>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Card variant="outlined" sx={{ p: 2, textAlign: "center" }}>
                <Typography color="text.secondary">نوبت‌های آینده</Typography>
                <Typography variant="h4" fontWeight={700} color="info.main">
                  {analyticsQ.data?.upcoming_count ?? 0}
                </Typography>
              </Card>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Card variant="outlined" sx={{ p: 2, textAlign: "center" }}>
                <Typography color="text.secondary">نرخ عدم حضور (No-Show)</Typography>
                <Typography variant="h4" fontWeight={700} color="warning.main">
                  {analyticsQ.data?.no_show_rate_pct ?? 0}%
                </Typography>
              </Card>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Card variant="outlined" sx={{ p: 2, textAlign: "center" }}>
                <Typography color="text.secondary">ضریب بهره‌وری ظرفیت</Typography>
                <Typography variant="h4" fontWeight={700} color="success.main">
                  {analyticsQ.data?.slot_utilization_pct ?? 0}%
                </Typography>
              </Card>
            </Grid>
          </Grid>
        </Paper>
      )}
    </Box>
  );
}
