import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  MenuItem,
  Paper,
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
import { usePermission } from "../../auth/access";
import PromotionsManagementModule from "./PromotionsManagementModule";

const POLICY_KINDS = [
  { value: "cancellation", label: "لغو و جابه‌جایی" },
  { value: "pro_benefit", label: "مزایای Pro" },
  { value: "payout", label: "پرداخت ارائه‌دهنده" },
  { value: "scheduling", label: "زمان‌بندی خدمت" },
];

/**
 * Phase 4 versioned policy & promotion management.
 */
export default function BookingPolicyPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("policies");
  const [kind, setKind] = useState("cancellation");
  const [feedback, setFeedback] = useState(null);
  const [newVersion, setNewVersion] = useState("");
  const [changeReason, setChangeReason] = useState("");
  const [activateReason, setActivateReason] = useState({});

  const canManage = usePermission("booking.operations.manage");

  const policiesQ = useQuery({
    queryKey: ["booking", "policies", kind],
    queryFn: () => bookingApi.listPolicies(kind),
    enabled: activeTab === "policies",
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["booking", "policies", kind] });

  const createMutation = useMutation({
    mutationFn: () =>
      bookingApi.createPolicyVersion(kind, {
        version: Number(newVersion),
        change_reason: changeReason || undefined,
      }),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "نسخه جدید ساخته شد" });
      setNewVersion("");
      setChangeReason("");
      invalidate();
    },
    onError: (err) =>
      setFeedback({
        severity: "error",
        message: normalizeApiError(err).message,
      }),
  });

  const activateMutation = useMutation({
    mutationFn: (version) =>
      bookingApi.activatePolicy(kind, version, {
        reason: activateReason[version] || "فعال‌سازی توسط مدیر",
      }),
    onSuccess: () => {
      setFeedback({ severity: "success", message: "سیاست فعال شد" });
      invalidate();
    },
    onError: (err) =>
      setFeedback({
        severity: "error",
        message: normalizeApiError(err).message,
      }),
  });

  const rows = policiesQ.data ?? [];

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom>
        مدیریت سیاست‌ها و تخفیف‌های نوبت‌دهی
      </Typography>

      {feedback ? (
        <Alert severity={feedback.severity} sx={{ mb: 2 }}>
          {feedback.message}
        </Alert>
      ) : null}

      <Tabs
        value={activeTab}
        onChange={(_, val) => setActiveTab(val)}
        sx={{ mb: 3, borderBottom: 1, borderColor: "divider" }}
      >
        <Tab value="policies" label="سیاست‌های رزرو و لغو" />
        <Tab value="promotions" label="کدهای تخفیف و پروموشن‌ها" />
      </Tabs>

      {activeTab === "promotions" ? (
        <PromotionsManagementModule />
      ) : (
        <>
          <Stack direction="row" spacing={2} sx={{ mb: 2 }} alignItems="center">
            <TextField
              select
              label="نوع سیاست"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              sx={{ minWidth: 200 }}
            >
              {POLICY_KINDS.map((k) => (
                <MenuItem key={k.value} value={k.value}>
                  {k.label}
                </MenuItem>
              ))}
            </TextField>
            {canManage ? (
              <>
                <TextField
                  label="نسخه جدید"
                  type="number"
                  value={newVersion}
                  onChange={(e) => setNewVersion(e.target.value)}
                  sx={{ width: 140 }}
                />
                <TextField
                  label="دلیل تغییر"
                  value={changeReason}
                  onChange={(e) => setChangeReason(e.target.value)}
                  sx={{ minWidth: 220 }}
                />
                <Button
                  variant="contained"
                  onClick={() => createMutation.mutate()}
                  disabled={!newVersion || createMutation.isPending}
                >
                  ساخت نسخه
                </Button>
              </>
            ) : null}
          </Stack>

          {policiesQ.isLoading ? (
            <Typography>در حال بارگذاری…</Typography>
          ) : policiesQ.isError ? (
            <Alert severity="error">
              {normalizeApiError(policiesQ.error).message}
            </Alert>
          ) : (
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>نسخه</TableCell>
                    <TableCell>فعال</TableCell>
                    <TableCell>اعتبارسنجی</TableCell>
                    <TableCell>تأیید</TableCell>
                    <TableCell>از تاریخ</TableCell>
                    {canManage ? <TableCell>فعال‌سازی</TableCell> : null}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((p) => (
                    <TableRow key={p.policy_id}>
                      <TableCell>{p.version}</TableCell>
                      <TableCell>
                        <Chip
                          label={p.active ? "فعال" : "غیرفعال"}
                          color={p.active ? "success" : "default"}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>{p.validation_status}</TableCell>
                      <TableCell>{p.approval_status}</TableCell>
                      <TableCell>
                        {p.effective_from
                          ? new Date(p.effective_from).toLocaleString("fa-IR")
                          : "—"}
                      </TableCell>
                      {canManage ? (
                        <TableCell>
                          {!p.active ? (
                            <Stack direction="row" spacing={1} alignItems="center">
                              <TextField
                                size="small"
                                label="دلیل فعال‌سازی"
                                value={activateReason[p.version] ?? ""}
                                onChange={(e) =>
                                  setActivateReason({
                                    ...activateReason,
                                    [p.version]: e.target.value,
                                  })
                                }
                              />
                              <Button
                                size="small"
                                variant="outlined"
                                onClick={() => activateMutation.mutate(p.version)}
                                disabled={activateMutation.isPending}
                              >
                                فعال کن
                              </Button>
                            </Stack>
                          ) : null}
                        </TableCell>
                      ) : null}
                    </TableRow>
                  ))}
                  {rows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6}>سیاستی یافت نشد</TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </>
      )}
    </Box>
  );
}
