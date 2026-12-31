import { useState, useMemo, useEffect } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { bookingApi } from "../../api/bookingApi";
import { normalizeApiError } from "../../api/http";
import { useAuth } from "../../context/AuthContext";
import { normalizeProviderServices } from "../../utils/providerServices";

const STATUS_LABELS = {
  HELD: "رزرو موقت",
  PENDING_CONFIRMATION: "در انتظار تأیید",
  CONFIRMED: "تأیید شده",
  IN_PROGRESS: "در حال انجام",
  COMPLETED: "تکمیل شده",
  CANCELLED: "لغو شده",
  EXPIRED: "منقضی شده",
  RESCHEDULED: "جابه‌جا شده",
  REJECTED: "رد شده",
  NO_SHOW: "عدم مراجعه",
};

const STATUS_COLORS = {
  HELD: "warning",
  PENDING_CONFIRMATION: "warning",
  CONFIRMED: "success",
  IN_PROGRESS: "info",
  COMPLETED: "default",
  CANCELLED: "error",
  EXPIRED: "default",
  RESCHEDULED: "secondary",
  REJECTED: "error",
  NO_SHOW: "error",
};

const WEEKDAYS_FA = ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"];

function slotLocationLabel(slot) {
  if (slot.location_title || slot.location_address) {
    return slot.location_title || slot.location_address;
  }
  return String(slot.modality || "").toLowerCase() === "in_person"
    ? "محل مراجعه نامشخص"
    : "";
}

export default function DoctorCalendarPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const currentUserId = user?.user_id || "";

  const [selectedProviderId, setSelectedProviderId] = useState(currentUserId);
  const [selectedLocationId, setSelectedLocationId] = useState("");
  const [viewMode, setViewMode] = useState("agenda"); // 'agenda' | 'day' | 'week' | 'month'
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [statusFilter, setStatusFilter] = useState("");
  const [feedback, setFeedback] = useState(null);

  // Modal states
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [openNewBookingDialog, setOpenNewBookingDialog] = useState(false);
  const [openCancelDialog, setOpenCancelDialog] = useState(false);
  const [openRescheduleDialog, setOpenRescheduleDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [newSlotId, setNewSlotId] = useState("");
  const [rescheduleSlotId, setRescheduleSlotId] = useState("");

  // New Booking Form State
  const [newPatientId, setNewPatientId] = useState("");
  const [newServiceKey, setNewServiceKey] = useState("");
  const [isOverbooking, setIsOverbooking] = useState(false);
  const [overbookingReason, setOverbookingReason] = useState("");

  // Accessible providers (for secretaries/managers)
  const accessibleProvidersQ = useQuery({
    queryKey: ["booking", "accessibleProviders"],
    queryFn: () => bookingApi.listAccessibleProviders(),
    enabled: Boolean(currentUserId),
  });

  const activeProviderId = selectedProviderId || currentUserId;

  // Locations Query
  const locationsQ = useQuery({
    queryKey: ["booking", "locations", activeProviderId],
    queryFn: () => bookingApi.listProviderLocations(activeProviderId),
    enabled: Boolean(activeProviderId),
  });

  // Services Query
  const servicesQ = useQuery({
    queryKey: ["booking", "services", activeProviderId],
    queryFn: () => bookingApi.getProviderServices(activeProviderId),
    enabled: Boolean(activeProviderId),
  });

  // Bookings query
  const bookingsQ = useQuery({
    queryKey: ["booking", "providerBookings", activeProviderId],
    queryFn: () =>
      user?.role === "doctor" && activeProviderId === currentUserId
        ? bookingApi.listProviderMine()
        : bookingApi.listOpsBookings({ provider_user_id: activeProviderId, limit: 100 }),
    enabled: Boolean(activeProviderId),
  });

  // Availability query
  const availabilityQ = useQuery({
    queryKey: ["booking", "availability", activeProviderId, selectedDate, newServiceKey],
    queryFn: () =>
      bookingApi.listAvailability(activeProviderId, {
        from: `${selectedDate}T00:00:00.000Z`,
        to: `${selectedDate}T23:59:59.000Z`,
        service_type_key: newServiceKey || undefined,
      }),
    enabled: Boolean(activeProviderId),
  });

  // Rescheduling has its own service and slot selection. Never reuse the
  // direct-booking service/slot state: an existing booking keeps its own service.
  const rescheduleAvailabilityQ = useQuery({
    queryKey: [
      "booking",
      "rescheduleAvailability",
      activeProviderId,
      selectedDate,
      selectedBooking?.booking_id,
      selectedBooking?.service_type_key,
      openRescheduleDialog,
    ],
    queryFn: () =>
      bookingApi.listAvailability(activeProviderId, {
        from: `${selectedDate}T00:00:00.000Z`,
        to: `${selectedDate}T23:59:59.000Z`,
        service_type_key: selectedBooking?.service_type_key,
      }),
    enabled: Boolean(
      activeProviderId &&
        openRescheduleDialog &&
        selectedBooking?.service_type_key,
    ),
  });

  // Weekly Schedule Query
  const weeklyScheduleQ = useQuery({
    queryKey: ["booking", "weeklySchedule", activeProviderId],
    queryFn: () => bookingApi.getWeeklySchedule(activeProviderId),
    enabled: Boolean(activeProviderId),
  });

  // Mutations
  const confirmMutation = useMutation({
    mutationFn: (bookingId) => bookingApi.confirmBooking(bookingId),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "نوبت با موفقیت تأیید شد." });
      queryClient.invalidateQueries({ queryKey: ["booking"] });
      setSelectedBooking(null);
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const checkinMutation = useMutation({
    mutationFn: (bookingId) =>
      bookingApi.recordAttendance(bookingId, { event_type: "PATIENT_JOINED", note: "ورود بیمار به مطب/کلینیک" }),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "ورود بیمار (Check-in) ثبت شد." });
      queryClient.invalidateQueries({ queryKey: ["booking"] });
      setSelectedBooking(null);
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const startSessionMutation = useMutation({
    mutationFn: (bookingId) =>
      bookingApi.recordAttendance(bookingId, { event_type: "PROVIDER_JOINED", note: "شروع ویزیت پزشک" }),
    onSuccess: () => {
      setFeedback({ severity: "info", message: "ویزیت در حال انجام است." });
      queryClient.invalidateQueries({ queryKey: ["booking"] });
      setSelectedBooking(null);
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const noShowMutation = useMutation({
    mutationFn: (bookingId) =>
      bookingApi.recordAttendance(bookingId, { event_type: "PATIENT_NO_SHOW", note: "عدم حضور بیمار در زمان مقرر" }),
    onSuccess: () => {
      setFeedback({ severity: "warning", message: "عدم حضور بیمار (No-Show) ثبت شد." });
      queryClient.invalidateQueries({ queryKey: ["booking"] });
      setSelectedBooking(null);
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const cancelMutation = useMutation({
    mutationFn: () =>
      bookingApi.cancelBooking(selectedBooking.booking_id, { reason: cancelReason || "لغو توسط پزشک/منشی" }),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "نوبت با موفقیت لغو و ظرفیت آزاد شد." });
      queryClient.invalidateQueries({ queryKey: ["booking"] });
      setOpenCancelDialog(false);
      setSelectedBooking(null);
      setCancelReason("");
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const rescheduleMutation = useMutation({
    mutationFn: () =>
      bookingApi.rescheduleBooking(selectedBooking.booking_id, {
        new_slot_id: rescheduleSlotId,
        reason: "جابه‌جایی نوبت توسط اپراتور",
      }),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "نوبت با موفقیت به زمان جدید منتقل شد." });
      queryClient.invalidateQueries({ queryKey: ["booking"] });
      setOpenRescheduleDialog(false);
      setSelectedBooking(null);
      setRescheduleSlotId("");
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const directBookingMutation = useMutation({
    mutationFn: () => {
      if (!newServiceKey) throw new Error("SERVICE_TYPE_REQUIRED");
      return bookingApi.createDirectBooking({
        patient_user_id: newPatientId,
        provider_user_id: activeProviderId,
        service_type_key: newServiceKey,
        slot_id: newSlotId || undefined,
        overbooking: isOverbooking,
        overbooking_reason: isOverbooking ? overbookingReason : undefined,
      });
    },
    onSuccess: () => {
      setFeedback({ severity: "success", message: "نوبت جدید با موفقیت ثبت شد." });
      queryClient.invalidateQueries({ queryKey: ["booking"] });
      setOpenNewBookingDialog(false);
      setNewPatientId("");
      setIsOverbooking(false);
      setOverbookingReason("");
      setNewSlotId("");
    },
    onError: (err) => setFeedback({ severity: "error", message: normalizeApiError(err).message }),
  });

  const rawBookings = Array.isArray(bookingsQ.data?.items)
    ? bookingsQ.data.items
    : Array.isArray(bookingsQ.data)
      ? bookingsQ.data
      : [];
  const filteredBookings = useMemo(() => {
    return rawBookings.filter((b) => {
      if (statusFilter && b.status !== statusFilter) return false;
      // Unknown location is not a match for an explicit location filter.
      if (selectedLocationId && b.location_id !== selectedLocationId) return false;
      return true;
    });
  }, [rawBookings, statusFilter, selectedLocationId]);

  const slots = useMemo(() => {
    const items = Array.isArray(availabilityQ.data) ? availabilityQ.data : [];
    return items.filter(
      (slot) => !selectedLocationId || slot.location_id === selectedLocationId,
    );
  }, [availabilityQ.data, selectedLocationId]);
  const rescheduleSlots = useMemo(() => {
    const items = Array.isArray(rescheduleAvailabilityQ.data)
      ? rescheduleAvailabilityQ.data
      : [];
    const bookingLocationId = selectedBooking?.location_id;
    return items.filter(
      (slot) => !bookingLocationId || slot.location_id === bookingLocationId,
    );
  }, [rescheduleAvailabilityQ.data, selectedBooking?.location_id]);
  const providers = Array.isArray(accessibleProvidersQ.data) ? accessibleProvidersQ.data : [];
  const locations = Array.isArray(locationsQ.data) ? locationsQ.data : [];
  const services = useMemo(
    () => normalizeProviderServices(servicesQ.data),
    [servicesQ.data],
  );

  useEffect(() => {
    setNewServiceKey((current) =>
      services.some((item) => item.service_type_key === current)
        ? current
        : services[0]?.service_type_key ?? "",
    );
  }, [services]);

  useEffect(() => {
    setSelectedLocationId("");
    setNewSlotId("");
    setRescheduleSlotId("");
  }, [activeProviderId]);

  useEffect(() => {
    setNewSlotId("");
  }, [newServiceKey]);

  useEffect(() => {
    setRescheduleSlotId("");
  }, [selectedBooking?.booking_id]);

  return (
    <Box sx={{ p: 3 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="h5" fontWeight={700}>
          تقویم و مدیریت نوبت‌ها
        </Typography>
        <Button
          variant="contained"
          color="primary"
          disabled={servicesQ.isLoading || services.length === 0}
          onClick={() => setOpenNewBookingDialog(true)}
        >
          + ثبت نوبت جدید / نوبت دستی
        </Button>
      </Stack>

      {feedback && (
        <Alert severity={feedback.severity} onClose={() => setFeedback(null)} sx={{ mb: 2 }}>
          {feedback.message}
        </Alert>
      )}

      {/* Filter Toolbar */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          {providers.length > 0 && (
            <Grid item xs={12} sm={3}>
              <FormControl fullWidth size="small">
                <InputLabel>انتخاب پزشک</InputLabel>
                <Select
                  value={activeProviderId}
                  label="انتخاب پزشک"
                  onChange={(e) => setSelectedProviderId(e.target.value)}
                >
                  <MenuItem value={currentUserId}>پزشک من ({user?.email})</MenuItem>
                  {providers.map((p) => (
                    <MenuItem key={p.provider_user_id} value={p.provider_user_id}>
                      دکتر {p.first_name || ""} {p.last_name || p.email} ({p.role})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          )}

          {locations.length > 0 && (
            <Grid item xs={12} sm={3}>
              <FormControl fullWidth size="small">
                <InputLabel>محل خدمت / مطب</InputLabel>
                <Select
                  value={selectedLocationId}
                  label="محل خدمت / مطب"
                  inputProps={{ "aria-label": "محل خدمت / مطب" }}
                  onChange={(e) => setSelectedLocationId(e.target.value)}
                >
                  <MenuItem value="">همه مطب‌ها و کلینیک‌ها</MenuItem>
                  {locations.map((loc) => (
                    <MenuItem key={loc.location_id} value={loc.location_id}>
                      {loc.title} ({loc.city})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          )}

          <Grid item xs={12} sm={3}>
            <TextField
              type="date"
              label="تاریخ"
              size="small"
              fullWidth
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid item xs={12} sm={3}>
            <FormControl fullWidth size="small">
              <InputLabel>وضعیت نوبت</InputLabel>
              <Select
                value={statusFilter}
                label="وضعیت نوبت"
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <MenuItem value="">همه وضعیت‌ها</MenuItem>
                {Object.keys(STATUS_LABELS).map((st) => (
                  <MenuItem key={st} value={st}>
                    {STATUS_LABELS[st]}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12}>
            <Tabs
              value={viewMode}
              onChange={(_, v) => setViewMode(v)}
              indicatorColor="primary"
              textColor="primary"
              variant="fullWidth"
            >
              <Tab value="agenda" label="لیست جامع (Agenda)" />
              <Tab value="day" label="نمای روز (Day)" />
              <Tab value="week" label="نمای هفته (Week)" />
              <Tab value="month" label="نمای ماه (Month)" />
            </Tabs>
          </Grid>
        </Grid>
      </Paper>

      {/* VIEW MODE 1: Agenda / List */}
      {viewMode === "agenda" && (
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6" gutterBottom>
            نوبت‌های ثبت‌شده ({filteredBookings.length} مورد)
          </Typography>
          {bookingsQ.isLoading ? (
            <Typography>در حال بارگذاری نوبت‌ها…</Typography>
          ) : filteredBookings.length === 0 ? (
            <Alert severity="info">هیچ نوبتی برای این فیلترها یافت نشد.</Alert>
          ) : (
            <Stack spacing={1.5}>
              {filteredBookings.map((b) => (
                <Card
                  key={b.booking_id}
                  variant="outlined"
                  sx={{
                    p: 2,
                    cursor: "pointer",
                    "&:hover": { borderColor: "primary.main", bgcolor: "action.hover" },
                  }}
                  onClick={() => setSelectedBooking(b)}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                        <Typography fontWeight={700}>{b.booking_number}</Typography>
                        <Chip
                          label={STATUS_LABELS[b.status] || b.status}
                          color={STATUS_COLORS[b.status] || "default"}
                          size="small"
                        />
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        بیمار: {b.patient_user_id?.slice(0, 8)} | خدمت: {b.service_type_key}
                      </Typography>
                    </Box>

                    <Stack direction="row" spacing={1}>
                      {b.status === "HELD" || b.status === "PENDING_CONFIRMATION" ? (
                        <Button
                          size="small"
                          variant="contained"
                          color="success"
                          onClick={(e) => {
                            e.stopPropagation();
                            confirmMutation.mutate(b.booking_id);
                          }}
                        >
                          تأیید نوبت
                        </Button>
                      ) : null}

                      {b.status === "CONFIRMED" ? (
                        <Button
                          size="small"
                          variant="outlined"
                          color="primary"
                          onClick={(e) => {
                            e.stopPropagation();
                            checkinMutation.mutate(b.booking_id);
                          }}
                        >
                          ثبت ورود (Check-in)
                        </Button>
                      ) : null}

                      <Button
                        size="small"
                        variant="text"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedBooking(b);
                        }}
                      >
                        جزئیات و عملیات ›
                      </Button>
                    </Stack>
                  </Stack>
                </Card>
              ))}
            </Stack>
          )}
        </Paper>
      )}

      {/* VIEW MODE 2: Day View */}
      {viewMode === "day" && (
        <Grid container spacing={2}>
          <Grid item xs={12} md={7}>
            <Paper sx={{ p: 2 }}>
              <Typography variant="h6" gutterBottom>
                ظرفیت و اسلات‌های قابل رزرو تاریخ {selectedDate}
              </Typography>
              {availabilityQ.isLoading ? (
                <Typography>در حال دریافت زمان‌های آزاد…</Typography>
              ) : slots.length === 0 ? (
                <Alert severity="warning">
                  هیچ اسلات آزادی برای این روز تولید نشده یا روز تعطیل است.
                </Alert>
              ) : (
                <Grid container spacing={1}>
                  {slots.map((s) => (
                    <Grid item xs={6} sm={4} key={s.slot_id}>
                      <Card
                        variant="outlined"
                        sx={{
                          p: 1.5,
                          textAlign: "center",
                          bgcolor: s.remaining_capacity > 0 ? "background.paper" : "action.disabledBackground",
                        }}
                      >
                        <Typography variant="subtitle2" fontWeight={700}>
                          {new Date(s.display_starts_at).toLocaleTimeString("fa-IR", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          ظرفیت باقی‌مانده: {s.remaining_capacity} از {s.capacity_total}
                        </Typography>
                        {slotLocationLabel(s) ? (
                          <Typography variant="caption" color="text.secondary">
                            {slotLocationLabel(s)}
                          </Typography>
                        ) : null}
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              )}
            </Paper>
          </Grid>

          <Grid item xs={12} md={5}>
            <Paper sx={{ p: 2 }}>
              <Typography variant="h6" gutterBottom>
                برنامه هفتگی تعریف‌شده پزشک
              </Typography>
              {weeklyScheduleQ.isLoading ? (
                <Typography>در حال بارگذاری برنامه…</Typography>
              ) : (
                <Stack spacing={1}>
                  {(weeklyScheduleQ.data?.windows ?? []).map((w) => (
                    <Box
                      key={w.window_id}
                      sx={{ p: 1, border: "1px solid", borderColor: "divider", borderRadius: 1 }}
                    >
                      <Typography variant="subtitle2" fontWeight={700}>
                        {WEEKDAYS_FA[w.weekday] || `روز ${w.weekday}`}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        شیفت کاری: {Math.floor(w.start_minute / 60).toString().padStart(2, "0")}:
                        {(w.start_minute % 60).toString().padStart(2, "0")} تا{" "}
                        {Math.floor(w.end_minute / 60).toString().padStart(2, "0")}:
                        {(w.end_minute % 60).toString().padStart(2, "0")} ({w.modality})
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              )}
            </Paper>
          </Grid>
        </Grid>
      )}

      {/* VIEW MODE 3: Week View */}
      {viewMode === "week" && (
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6" gutterBottom>
            نمای هفتگی نوبت‌ها و اسلات‌های پزشک
          </Typography>
          <Grid container spacing={1}>
            {WEEKDAYS_FA.map((dayName, idx) => {
              const dayBookings = filteredBookings.filter((b) => {
                const bDate = new Date(b.created_at);
                return bDate.getDay() === idx;
              });

              return (
                <Grid item xs={12} sm={6} md={1.7} key={idx}>
                  <Card variant="outlined" sx={{ p: 1.5, minHeight: 180 }}>
                    <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                      {dayName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {dayBookings.length} نوبت ثبت‌شده
                    </Typography>
                    <Divider sx={{ my: 1 }} />
                    <Stack spacing={0.5}>
                      {dayBookings.slice(0, 3).map((b) => (
                        <Chip
                          key={b.booking_id}
                          label={b.booking_number}
                          size="small"
                          color={STATUS_COLORS[b.status] || "default"}
                          onClick={() => setSelectedBooking(b)}
                        />
                      ))}
                      {dayBookings.length > 3 && (
                        <Typography variant="caption" color="text.secondary">
                          + {dayBookings.length - 3} نوبت دیگر
                        </Typography>
                      )}
                    </Stack>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        </Paper>
      )}

      {/* VIEW MODE 4: Month View */}
      {viewMode === "month" && (
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6" gutterBottom>
            تقویم ماهانه و تراکم نوبت‌ها
          </Typography>
          <Grid container spacing={1}>
            {Array.from({ length: 30 }).map((_, i) => {
              const dayNum = i + 1;
              const count = filteredBookings.filter((b) => new Date(b.created_at).getDate() === dayNum).length;
              return (
                <Grid item xs={4} sm={2} md={1.7} key={i}>
                  <Card
                    variant="outlined"
                    sx={{
                      p: 1,
                      textAlign: "center",
                      cursor: "pointer",
                      bgcolor: count > 0 ? "action.hover" : "background.paper",
                    }}
                    onClick={() => {
                      const d = new Date();
                      d.setDate(dayNum);
                      setSelectedDate(d.toISOString().slice(0, 10));
                      setViewMode("day");
                    }}
                  >
                    <Typography variant="subtitle2" fontWeight={700}>
                      روز {dayNum}
                    </Typography>
                    <Chip
                      label={`${count} نوبت`}
                      size="small"
                      color={count > 0 ? "primary" : "default"}
                      sx={{ mt: 0.5 }}
                    />
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        </Paper>
      )}

      {/* Appointment Detail Dialog */}
      <Dialog open={Boolean(selectedBooking)} onClose={() => setSelectedBooking(null)} maxWidth="sm" fullWidth>
        {selectedBooking && (
          <>
            <DialogTitle>
              جزئیات نوبت {selectedBooking.booking_number}
            </DialogTitle>
            <DialogContent dividers>
              <Stack spacing={2}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography color="text.secondary">وضعیت فعلی:</Typography>
                  <Chip
                    label={STATUS_LABELS[selectedBooking.status] || selectedBooking.status}
                    color={STATUS_COLORS[selectedBooking.status] || "default"}
                    size="small"
                  />
                </Stack>
                <Divider />
                <Typography variant="body2">
                  <strong>شناسه بیمار:</strong> {selectedBooking.patient_user_id}
                </Typography>
                <Typography variant="body2">
                  <strong>شناسه پزشک:</strong> {selectedBooking.provider_user_id}
                </Typography>
                <Typography variant="body2">
                  <strong>نوع خدمت:</strong> {selectedBooking.service_type_key}
                </Typography>
                <Typography variant="body2">
                  <strong>تاریخ ایجاد:</strong> {new Date(selectedBooking.created_at).toLocaleString("fa-IR")}
                </Typography>
                {selectedBooking.confirmed_at && (
                  <Typography variant="body2">
                    <strong>زمان تأیید:</strong> {new Date(selectedBooking.confirmed_at).toLocaleString("fa-IR")}
                  </Typography>
                )}
                {selectedBooking.cancellation_reason && (
                  <Alert severity="error">
                    علت لغو: {selectedBooking.cancellation_reason}
                  </Alert>
                )}
              </Stack>
            </DialogContent>
            <DialogActions sx={{ flexWrap: "wrap", gap: 1 }}>
              {selectedBooking.status === "HELD" || selectedBooking.status === "PENDING_CONFIRMATION" ? (
                <Button
                  variant="contained"
                  color="success"
                  onClick={() => confirmMutation.mutate(selectedBooking.booking_id)}
                >
                  تأیید نوبت
                </Button>
              ) : null}

              {selectedBooking.status === "CONFIRMED" && (
                <>
                  <Button
                    variant="outlined"
                    color="primary"
                    onClick={() => checkinMutation.mutate(selectedBooking.booking_id)}
                  >
                    ثبت ورود بیمار
                  </Button>
                  <Button
                    variant="contained"
                    color="info"
                    onClick={() => startSessionMutation.mutate(selectedBooking.booking_id)}
                  >
                    شروع ویزیت
                  </Button>
                  <Button
                    variant="outlined"
                    color="warning"
                    onClick={() => noShowMutation.mutate(selectedBooking.booking_id)}
                  >
                    ثبت عدم حضور (No-Show)
                  </Button>
                </>
              )}

              {selectedBooking.status === "CONFIRMED" || selectedBooking.status === "HELD" ? (
                <>
                  <Button
                    variant="outlined"
                    color="secondary"
                    onClick={() => {
                      setRescheduleSlotId("");
                      setOpenRescheduleDialog(true);
                    }}
                  >
                    جابه‌جایی نوبت
                  </Button>
                  <Button
                    variant="outlined"
                    color="error"
                    onClick={() => setOpenCancelDialog(true)}
                  >
                    لغو نوبت
                  </Button>
                </>
              ) : null}

              <Button onClick={() => setSelectedBooking(null)}>بستن</Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Cancel Reason Dialog */}
      <Dialog open={openCancelDialog} onClose={() => setOpenCancelDialog(false)} maxWidth="xs" fullWidth>
        <DialogTitle>لغو نوبت</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="علت لغو نوبت"
            multiline
            rows={3}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenCancelDialog(false)}>انصراف</Button>
          <Button
            variant="contained"
            color="error"
            onClick={() => cancelMutation.mutate()}
            disabled={cancelMutation.isPending}
          >
            تأیید لغو
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reschedule Dialog */}
      <Dialog
        open={openRescheduleDialog}
        onClose={() => {
          setOpenRescheduleDialog(false);
          setRescheduleSlotId("");
        }}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>جابه‌جایی نوبت</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            یک اسلات خالی جدید برای جابه‌جایی انتخاب کنید:
          </Typography>
          {!selectedBooking?.service_type_key && (
            <Alert severity="error" sx={{ mb: 2 }}>
              نوع خدمت نوبت در دسترس نیست؛ جابه‌جایی بدون خدمت مشخص انجام نمی‌شود.
            </Alert>
          )}
          <FormControl fullWidth size="small">
            <InputLabel>اسلات مقصد</InputLabel>
            <Select
              value={rescheduleSlotId}
              label="اسلات مقصد"
              inputProps={{ "aria-label": "اسلات مقصد" }}
              onChange={(e) => setRescheduleSlotId(e.target.value)}
            >
              {rescheduleSlots.map((s) => (
                <MenuItem key={s.slot_id} value={s.slot_id}>
                  {new Date(s.display_starts_at).toLocaleTimeString("fa-IR")} (ظرفیت: {s.remaining_capacity}){slotLocationLabel(s) ? ` — ${slotLocationLabel(s)}` : ""}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setOpenRescheduleDialog(false);
              setRescheduleSlotId("");
            }}
          >
            انصراف
          </Button>
          <Button
            variant="contained"
            color="secondary"
            onClick={() => rescheduleMutation.mutate()}
            disabled={
              !rescheduleSlotId ||
              !selectedBooking?.service_type_key ||
              rescheduleAvailabilityQ.isLoading ||
              rescheduleMutation.isPending
            }
          >
            تأیید جابه‌جایی
          </Button>
        </DialogActions>
      </Dialog>

      {/* Direct Booking & Overbooking Dialog */}
      <Dialog open={openNewBookingDialog} onClose={() => setOpenNewBookingDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>ثبت نوبت مستقیم توسط منشی / پزشک</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <TextField
              label="شناسه کاربری بیمار (UUID)"
              fullWidth
              size="small"
              value={newPatientId}
              onChange={(e) => setNewPatientId(e.target.value)}
              placeholder="مثال: 10000000-0000-0000-0000-000000000001"
            />
            <FormControl fullWidth size="small">
              <InputLabel>نوع خدمت</InputLabel>
              <Select value={newServiceKey} label="نوع خدمت" onChange={(e) => setNewServiceKey(e.target.value)}>
                {services.map((srv) => (
                  <MenuItem key={srv.service_type_key} value={srv.service_type_key}>
                    {srv.title} ({srv.duration_minutes ?? "—"} دقیقه - {srv.price_amount_minor == null ? "قیمت در دسترس نیست" : `${srv.price_amount_minor.toLocaleString("fa-IR")} ریال`})
                  </MenuItem>
                ))}
                {services.length === 0 && (
                  <MenuItem value="" disabled>
                    خدمت مجاز در دسترس نیست
                  </MenuItem>
                )}
              </Select>
            </FormControl>

            <FormControl fullWidth size="small">
              <InputLabel>اسلات زمان (اختیاری)</InputLabel>
              <Select value={newSlotId} label="اسلات زمان (اختیاری)" onChange={(e) => setNewSlotId(e.target.value)}>
                <MenuItem value="">بدون اسلات مشخص (رزرو دستی)</MenuItem>
                {slots.map((s) => (
                  <MenuItem key={s.slot_id} value={s.slot_id}>
                    {new Date(s.display_starts_at).toLocaleTimeString("fa-IR")}{slotLocationLabel(s) ? ` — ${slotLocationLabel(s)}` : ""}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Stack direction="row" spacing={1} alignItems="center">
              <input
                type="checkbox"
                id="overbooking-check"
                checked={isOverbooking}
                onChange={(e) => setIsOverbooking(e.target.checked)}
              />
              <label htmlFor="overbooking-check">
                <strong>نوبت خارج از ظرفیت (Overbooking)</strong>
              </label>
            </Stack>

            {isOverbooking && (
              <TextField
                label="علت صدور نوبت فوق‌العاده / خارج از ظرفیت"
                fullWidth
                multiline
                rows={2}
                value={overbookingReason}
                onChange={(e) => setOverbookingReason(e.target.value)}
                placeholder="مثلاً: وضعیت اورژانسی با دستور کتبی پزشک"
              />
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenNewBookingDialog(false)}>انصراف</Button>
          <Button
            variant="contained"
            color="primary"
            onClick={() => directBookingMutation.mutate()}
            disabled={
              !newPatientId ||
              !newServiceKey ||
              services.length === 0 ||
              !services.some((srv) => srv.service_type_key === newServiceKey) ||
              directBookingMutation.isPending
            }
          >
            ثبت و تأیید نوبت
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
