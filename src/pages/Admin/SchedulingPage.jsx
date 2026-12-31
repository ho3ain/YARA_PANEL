import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Paper,
  Stack,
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

import { bookingApi } from "../../api/bookingApi";
import { normalizeApiError } from "../../api/http";
import { normalizeProviderServices } from "../../utils/providerServices";

/**
 * Phase 4 scheduling ops: real bookable availability per provider,
 * slot generation from weekly windows, and schedule exceptions
 * (holidays / leave / unavailability).
 */
export default function SchedulingPage() {
  const queryClient = useQueryClient();
  const [providerId, setProviderId] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [days, setDays] = useState(14);
  const [serviceTypeKey, setServiceTypeKey] = useState("");
  const [exceptionsText, setExceptionsText] = useState("");

  const servicesQ = useQuery({
    queryKey: ["booking", "services", providerId],
    queryFn: () => bookingApi.getProviderServices(providerId),
    enabled: Boolean(providerId),
  });
  const approvedServices = useMemo(
    () => normalizeProviderServices(servicesQ.data),
    [servicesQ.data],
  );

  useEffect(() => {
    setServiceTypeKey("");
  }, [providerId]);

  const availabilityQ = useQuery({
    queryKey: ["booking", "availability", providerId, serviceTypeKey],
    queryFn: () =>
      bookingApi.listAvailability(providerId, { service_type_key: serviceTypeKey }),
    enabled: Boolean(providerId && serviceTypeKey),
  });

  const generateMutation = useMutation({
    mutationFn: () => {
      if (!approvedServices.some((service) => service.key === serviceTypeKey)) {
        throw new Error("SERVICE_TYPE_REQUIRED");
      }
      return bookingApi.generateSlots(providerId, {
        days: Number(days) || 14,
        service_type_key: serviceTypeKey,
      });
    },
    onSuccess: (res) => {
      setFeedback({
        severity: "success",
        message: `تولید شد: ${res?.generated ?? 0} اسلات`,
      });
      queryClient.invalidateQueries({
        queryKey: ["booking", "availability", providerId, serviceTypeKey],
      });
    },
    onError: (err) =>
      setFeedback({
        severity: "error",
        message: normalizeApiError(err).message,
      }),
  });

  const exceptionsMutation = useMutation({
    mutationFn: () => {
      const exceptions = exceptionsText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [date, type] = line.split(",").map((s) => s.trim());
          return {
            exception_date: date,
            exception_type: type || "UNAVAILABLE",
          };
        });
      return bookingApi.replaceExceptions(providerId, { exceptions });
    },
    onSuccess: (res) => {
      setFeedback({
        severity: "success",
        message: `استثناها ذخیره شد: ${res?.count ?? 0}`,
      });
    },
    onError: (err) =>
      setFeedback({
        severity: "error",
        message: normalizeApiError(err).message,
      }),
  });

  const slots = availabilityQ.data ?? [];

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom>
        زمان‌بندی و ظرفیت
      </Typography>

      {feedback ? (
        <Alert severity={feedback.severity} sx={{ mb: 2 }}>
          {feedback.message}
        </Alert>
      ) : null}

      <Stack direction="row" spacing={2} sx={{ mb: 2 }} alignItems="center">
        <TextField
          label="شناسه ارائه‌دهنده"
          value={providerId}
          onChange={(e) => setProviderId(e.target.value)}
          sx={{ minWidth: 320 }}
        />
        <TextField
          label="روزهای آینده"
          type="number"
          value={days}
          onChange={(e) => setDays(e.target.value)}
          sx={{ width: 140 }}
        />
        <TextField
          select
          label="نوع خدمت"
          value={serviceTypeKey}
          onChange={(e) => setServiceTypeKey(e.target.value)}
          disabled={servicesQ.isLoading || approvedServices.length === 0}
          sx={{ minWidth: 220 }}
          SelectProps={{ native: true }}
        >
          <option value="">انتخاب خدمت تأییدشده</option>
          {approvedServices.map((service) => (
            <option key={service.service_type_id ?? service.key} value={service.key}>
              {service.name ?? service.key}
            </option>
          ))}
        </TextField>
        {servicesQ.isError ? (
          <Alert severity="error">
            {normalizeApiError(servicesQ.error).message}
          </Alert>
        ) : null}
        <Button
          variant="contained"
          onClick={() => generateMutation.mutate()}
          disabled={!providerId || !approvedServices.some((service) => service.key === serviceTypeKey) || generateMutation.isPending}
        >
          تولید اسلات
        </Button>
      </Stack>

      <Typography variant="subtitle1" gutterBottom>
        استثناهای برنامه (هر خط: YYYY-MM-DD, HOLIDAY|LEAVE|UNAVAILABLE)
      </Typography>
      <TextField
        multiline
        rows={3}
        fullWidth
        value={exceptionsText}
        onChange={(e) => setExceptionsText(e.target.value)}
        placeholder={"2026-12-01, HOLIDAY\n2026-12-02, LEAVE"}
        sx={{ mb: 2 }}
      />
      <Button
        variant="outlined"
        onClick={() => exceptionsMutation.mutate()}
        disabled={!providerId || exceptionsMutation.isPending}
        sx={{ mb: 3 }}
      >
        ذخیره استثناها
      </Button>

      {providerId ? (
        availabilityQ.isLoading ? (
          <Typography>در حال بارگذاری…</Typography>
        ) : availabilityQ.isError ? (
          <Alert severity="error">
            {normalizeApiError(availabilityQ.error).message}
          </Alert>
        ) : (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>شروع</TableCell>
                  <TableCell>پایان</TableCell>
                  <TableCell>ظرفیت کل</TableCell>
                  <TableCell>رزروشده</TableCell>
                  <TableCell>باقی‌مانده</TableCell>
                  <TableCell>محل خدمت</TableCell>
                  <TableCell>منطقه زمانی</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {slots.map((s) => (
                  <TableRow key={s.slot_id}>
                    <TableCell>
                      {new Date(s.display_starts_at).toLocaleString("fa-IR")}
                    </TableCell>
                    <TableCell>
                      {new Date(s.display_ends_at).toLocaleString("fa-IR")}
                    </TableCell>
                    <TableCell>{s.capacity_total}</TableCell>
                    <TableCell>{s.capacity_reserved}</TableCell>
                    <TableCell>{s.remaining_capacity}</TableCell>
                    <TableCell>{s.location_title || s.location_address || "—"}</TableCell>
                    <TableCell>{s.display_timezone}</TableCell>
                  </TableRow>
                ))}
                {slots.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7}>اسلات آزادی یافت نشد</TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </TableContainer>
        )
      ) : null}
    </Box>
  );
}
