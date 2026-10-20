import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  MenuItem,
  Paper,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  useConnectedPatients,
  useConnectionDecisionMutation,
  useConnectionLookupMutation,
} from "../../api/hooks";
import {
  describeConnectionError,
  PHARMACY_PERMISSION_LABELS,
} from "../../utils/connectionErrors";

/**
 * PHR Phase-4 — Connected Patients («بیماران متصل»).
 *
 * The pharmacy workspace speaks the CONNECTION concept only — it is not a
 * CRM: the former «customers» pages were removed from the panel because a
 * customer-management surface would duplicate this one under a forbidden
 * concept. ONE shared connection system with the Patient App (no parallel
 * model): the PATIENT generates a short-lived 6-digit code (or QR) inside
 * their app; the pharmacist here only VALIDATES that code and
 * ACCEPTS/REJECTS the pending request. Code creation is deliberately NOT
 * offered on this page — the panel cannot mint codes, and pretending
 * otherwise would be a fake capability.
 *
 * Truthfulness & privacy rules pinned by the tests:
 *   - No patient PII anywhere: the list shows the backend's opaque short
 *     patient reference and metadata only. The lookup result shows request
 *     metadata (type/expiry/permissions) — never identity data. Raw UUIDs
 *     (connection id / patient_id) are never rendered.
 *   - The list is REAL server-side pagination (page/limit/total come from the
 *     backend envelope) with a truthful count — no fake client-side paging,
 *     no silent 50-row window presented as "everyone".
 *   - Errors map through utils/connectionErrors (invalid/expired/rate-limited/
 *     forbidden/duplicate/network) — raw backend strings are never rendered,
 *     and 429 is surfaced honestly (never auto-retried).
 *   - Revocation belongs to the data owner: the patient revokes from their
 *     app (server-enforced). This page offers NO fake revoke/disconnect
 *     button.
 *   - Loading, empty, error and success states are all explicit; no optimistic
 *     updates — after a decision the list is refetched from the server.
 */

const CONNECTION_STATUS_LABELS = {
  active: { label: "فعال", color: "success" },
  revoked: { label: "لغوشده", color: "default" },
};

const PAGE_SIZE = 10;
const faNum = (n) => Number(n ?? 0).toLocaleString("fa-IR");

export default function PharmacyConnectionsPage() {
  const [code, setCode] = useState("");
  const [lookupResult, setLookupResult] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [lookupError, setLookupError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // PHR Phase-4 — Connected Patients list state: the status filter and the
  // page number are the ONLY inputs; the rows, total and echoed page all come
  // from the server envelope (never invented client-side).
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  // A filter change is a new dataset — jump back to page 1 truthfully.
  useEffect(() => {
    setPage(1);
  }, [statusFilter]);

  const lookup = useConnectionLookupMutation();
  const decision = useConnectionDecisionMutation();
  const {
    data: connectionsPage,
    isPending,
    isFetching,
    isError,
    error,
    refetch,
  } = useConnectedPatients({ status: statusFilter, page, limit: PAGE_SIZE });

  const connectionList = connectionsPage?.items ?? [];
  const total = connectionsPage?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const busy = lookup.isPending || decision.isPending;
  const forbidden =
    (error?.status ?? error?.response?.status ?? null) === 403;

  const normalizedCode = code.replace(/\D/g, "").slice(0, 6);
  const codeValid = normalizedCode.length === 6;

  const resetFlow = () => {
    setLookupResult(null);
    setLookupError(null);
    setCode("");
  };

  const runLookup = async (event) => {
    event.preventDefault();
    if (!codeValid || busy) return; // no duplicate submits, no invalid fires
    setLookupError(null);
    setSuccessMessage(null);
    try {
      const res = await lookup.mutateAsync(normalizedCode);
      setLookupResult(res?.data ?? res);
    } catch (error) {
      setLookupResult(null);
      setLookupError(describeConnectionError(error, "lookup"));
    }
  };

  const runDecision = (action) => async () => {
    const requestId = lookupResult?.connection_request?.id;
    if (!requestId || busy) return;
    setActionError(null);
    setSuccessMessage(null);
    try {
      await decision.mutateAsync({ action, id: requestId });
      resetFlow();
      setSuccessMessage(
        action === "accept"
          ? "اتصال با موفقیت برقرار شد؛ بیمار اکنون به فهرست اتصال‌های این داروخانه اضافه شده است."
          : "درخواست اتصال رد شد.",
      );
    } catch (error) {
      setActionError(describeConnectionError(error, action));
      // A 404/410 on accept means the request state moved (consumed/expired)
      // — the honest recovery is to clear the stale lookup result.
      const status = error?.status ?? error?.response?.status ?? null;
      if (status === 404 || status === 410) resetFlow();
    }
  };

  const request = lookupResult?.connection_request ?? null;
  const expiresAt = request?.expires_at ? new Date(request.expires_at) : null;

  return (
    <Box sx={{ display: "grid", gap: 3 }}>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h5" fontWeight={700} gutterBottom>
          بیماران متصل
        </Typography>
        <Typography variant="body2" color="text.secondary">
          بیمار در اپلیکیشن یارا یک کد ۶ رقمی کوتاه‌مدت (یا QR همان کد) می‌سازد؛
          شما همان کد را اینجا اعتبارسنجی و درخواست را پذیرش یا رد می‌کنید.
          ساخت کد فقط در سمت بیمار ممکن است — این صفحه کدی تولید نمی‌کند.
          این فهرست، فهرست اتصال‌های واقعی همین داروخانه است — نه یک سیستم
          مدیریت مشتری.
        </Typography>
      </Paper>

      {successMessage && (
        <Alert severity="success" onClose={() => setSuccessMessage(null)}>
          {successMessage}
        </Alert>
      )}

      {/* --- validate + decide --- */}
      <Paper sx={{ p: 3 }} aria-labelledby="connect-new-title">
        <Typography variant="subtitle1" fontWeight={700} id="connect-new-title" gutterBottom>
          اتصال بیمار جدید
        </Typography>

        <Box component="form" onSubmit={runLookup} noValidate>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems={{ sm: "flex-start" }}>
            <TextField
              label="کد ۶ رقمی بیمار"
              value={code}
              onChange={(event) => {
                setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                setLookupError(null);
              }}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="مثلاً ۴۸۲۷۳۱"
              error={Boolean(lookupError)}
              helperText={
                lookupError
                  ? lookupError.message
                  : "کد را دقیقاً همان‌طور که بیمار در اپ یارا می‌بیند وارد کنید."
              }
              disabled={busy}
              sx={{ maxWidth: 260 }}
              inputProps={{ "aria-label": "کد اتصال بیمار", maxLength: 6 }}
            />
            <Button
              type="submit"
              variant="contained"
              disabled={!codeValid || busy}
              startIcon={lookup.isPending ? <CircularProgress size={16} /> : null}
            >
              اعتبارسنجی کد
            </Button>
          </Stack>
        </Box>

        {lookupError?.correlationId && (
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
            شناسهٔ پیگیری: {lookupError.correlationId}
          </Typography>
        )}

        {request && (
          <Paper variant="outlined" sx={{ p: 2, mt: 2 }} role="group" aria-label="درخواست اتصال پیدا شده">
            <Typography variant="subtitle2" fontWeight={700} gutterBottom>
              درخواست اتصال معتبر است
            </Typography>
            <Typography variant="body2">
              نوع اتصال:{" "}
              {request.connection_type === "pharmacy" ? "بیمار به داروخانه" : request.connection_type}
            </Typography>
            <Typography variant="body2">
              انقضا:{" "}
              {expiresAt ? expiresAt.toLocaleString("fa-IR") : "نامشخص"}
            </Typography>
            <Box sx={{ display: "flex", gap: 0.75, flexWrap: "wrap", mt: 1 }}>
              {(request.requested_permissions ?? []).map((permission) => (
                <Chip
                  key={permission}
                  size="small"
                  variant="outlined"
                  label={PHARMACY_PERMISSION_LABELS[permission] ?? permission}
                />
              ))}
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
              هیچ اطلاعات هویتی بیمار نمایش داده نمی‌شود؛ پس از پذیرش، بیمار با
              یک ارجاع کوتاه و امن در فهرست زیر دیده می‌شود.
            </Typography>

            {actionError && (
              <Alert severity="error" sx={{ mt: 1.5 }}>
                {actionError.message}
              </Alert>
            )}

            <Stack direction="row" spacing={1.5} sx={{ mt: 2 }}>
              <Button
                variant="contained"
                color="success"
                onClick={runDecision("accept")}
                disabled={busy}
                startIcon={decision.isPending ? <CircularProgress size={16} /> : null}
              >
                پذیرش اتصال
              </Button>
              <Button
                variant="outlined"
                color="error"
                onClick={runDecision("reject")}
                disabled={busy}
              >
                رد درخواست
              </Button>
              <Button variant="text" onClick={resetFlow} disabled={busy}>
                انصراف
              </Button>
            </Stack>
          </Paper>
        )}
      </Paper>

      <Divider />

      {/* --- Connected Patients (this pharmacy only) --- */}
      <Paper sx={{ p: 3 }} aria-labelledby="connections-list-title">
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ sm: "center" }}
          spacing={1.5}
        >
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
            <Typography variant="subtitle1" fontWeight={700} id="connections-list-title">
              بیماران متصل به این داروخانه
            </Typography>
            {!isPending && !isError && (
              <Chip
                size="small"
                variant="outlined"
                label={
                  statusFilter === "ALL"
                    ? `${faNum(total)} بیمار`
                    : statusFilter === "active"
                      ? `${faNum(total)} بیمار فعال`
                      : `${faNum(total)} اتصال لغوشده`
                }
              />
            )}
          </Stack>
          <Stack direction="row" spacing={1} alignItems="center">
            <TextField
              select
              size="small"
              label="وضعیت"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              inputProps={{ "aria-label": "فیلتر وضعیت اتصال" }}
              sx={{ minWidth: 130 }}
            >
              <MenuItem value="ALL">همه</MenuItem>
              <MenuItem value="active">فعال</MenuItem>
              <MenuItem value="revoked">لغوشده</MenuItem>
            </TextField>
            <Button size="small" onClick={() => refetch()} disabled={isPending || isFetching}>
              تازه‌سازی
            </Button>
          </Stack>
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 2 }}>
          فقط دادهٔ همین داروخانه (جداسازی سمت سرور) و بدون هیچ اطلاعات هویتی؛
          شمارش و صفحه‌بندی واقعی از سمت سرور می‌آید. لغو اتصال در اختیار خودِ
          بیمار است و از اپ یارا انجام می‌شود — این صفحه دکمهٔ لغو جعلی ندارد.
        </Typography>

        {isError && (
          <Alert
            severity={forbidden ? "warning" : "error"}
            action={
              forbidden ? null : (
                <Button color="inherit" size="small" onClick={() => refetch()}>
                  تلاش دوباره
                </Button>
              )
            }
          >
            {forbidden
              ? "عضویت شما در این داروخانه دسترسی فعال به فهرست بیماران متصل ندارد (معلق یا بدون عضویت فعال). این وضعیت سمت سرور اعمال می‌شود."
              : "دریافت فهرست بیماران متصل با مشکل مواجه شد."}
          </Alert>
        )}

        {isPending && (
          <Stack
            spacing={1}
            role="status"
            aria-label="در حال بارگذاری بیماران متصل"
            aria-busy="true"
          >
            {[0, 1].map((i) => (
              <Skeleton key={i} variant="rectangular" height={56} />
            ))}
          </Stack>
        )}

        {!isPending && !isError && total === 0 && (
          <Alert severity="info" icon={false}>
            {statusFilter === "ALL"
              ? "هنوز هیچ بیماری به این داروخانه متصل نشده است. از بیمار بخواهید در اپ یارا کد اتصال بسازد و آن را در بخش بالا وارد کنید."
              : statusFilter === "active"
                ? "هیچ اتصال فعالی با این فیلتر وجود ندارد."
                : "هیچ اتصال لغوشده‌ای با این فیلتر وجود ندارد."}
          </Alert>
        )}

        {!isPending &&
          connectionList.map((connection) => {
            const statusMeta =
              CONNECTION_STATUS_LABELS[connection.status] ?? {
                label: connection.status,
                color: "default",
              };
            return (
              <Paper
                key={connection.id}
                variant="outlined"
                sx={{ p: 1.5, mb: 1 }}
                role="group"
                aria-label={`اتصال بیمار ${connection.patient_ref} — ${statusMeta.label}`}
              >
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  justifyContent="space-between"
                  spacing={0.5}
                >
                  <Box>
                    <Typography variant="body2" fontWeight={600}>
                      بیمار ••••{connection.patient_ref}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      پذیرش: {new Date(connection.created_at).toLocaleDateString("fa-IR")}
                      {" — "}مجوزها: {faNum(connection.permissions_count)} مورد
                      {connection.revoked_at
                        ? ` — لغو: ${new Date(connection.revoked_at).toLocaleDateString("fa-IR")}`
                        : ""}
                    </Typography>
                  </Box>
                  <Chip size="small" color={statusMeta.color} label={statusMeta.label} />
                </Stack>
              </Paper>
            );
          })}

        {/* REAL pagination — driven by the server's total; hidden entirely
            when everything fits on one page (no decorative controls). */}
        {!isPending && !isError && total > PAGE_SIZE && (
          <Stack
            direction="row"
            justifyContent="center"
            alignItems="center"
            spacing={1.5}
            sx={{ mt: 2 }}
            role="navigation"
            aria-label="صفحه‌بندی بیماران متصل"
          >
            <Button
              size="small"
              variant="outlined"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1 || isFetching}
            >
              قبلی
            </Button>
            <Typography variant="body2">
              صفحهٔ {faNum(page)} از {faNum(pageCount)}
            </Typography>
            <Button
              size="small"
              variant="outlined"
              onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
              disabled={page >= pageCount || isFetching}
            >
              بعدی
            </Button>
          </Stack>
        )}
      </Paper>
    </Box>
  );
}
