import { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Drawer,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

import { useAdminAudit } from "../../api/hooks";
import { usePermission } from "../../auth/access";
import { exportAdminAudit } from "../../api/adminApi";

/**
 * OPS-033 — the Admin Audit Center. REAL audit rows only (masked payloads —
 * the server never dumps raw JSONB). WHO/WHAT/WHEN/TARGET/RESULT as
 * structured columns; a drawer shows the masked payload of a row. Export is
 * a separate permission and a THROTTLED server action: a 429 is shown
 * truthfully with the server's Retry-After — never retried in a loop.
 */
const faResult = { allowed: "مجاز", denied: "ردشده" };

export default function AuditCenterPage() {
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(20);
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState("");
  const [actor, setActor] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selected, setSelected] = useState(null);
  const [exportState, setExportState] = useState({ busy: false, error: null, info: null });

  const filters = useMemo(
    () => ({
      page: page + 1,
      limit,
      action: action || undefined,
      entity_type: entityType || undefined,
      actor: actor || undefined,
      from: from || undefined,
      to: to || undefined,
    }),
    [page, limit, action, entityType, actor, from, to],
  );

  const { data, isPending, isError, isFetching, refetch } = useAdminAudit(filters);
  const canExport = usePermission("audit.export");
  const items = Array.isArray(data?.items) ? data.items : [];

  const applyFilters = (setter) => (e) => {
    setPage(0);
    setter(e.target.value.trim ? e.target.value.trim() : e.target.value);
  };

  const downloadExport = async () => {
    setExportState({ busy: true, error: null, info: null });
    try {
      const res = await exportAdminAudit(filters);
      const blob = new Blob([res.data ?? ""], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `audit-export-${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setExportState({ busy: false, error: null, info: "خروجی CSV آماده شد." });
    } catch (err) {
      setExportState({
        busy: false,
        error:
          err?.code === "AUDIT_EXPORT_THROTTLED"
            ? `تعداد خروجی‌ها بیش از حد مجاز است؛ پس از ${err?.details?.retry_after_sec ?? 60} ثانیه دوباره تلاش کنید.`
            : "تهیهٔ خروجی ناموفق بود.",
        info: null,
      });
    }
  };

  const chip = (label, onRemove) => (
    <Chip
      key={label}
      label={label}
      size="small"
      onDelete={onRemove}
      sx={{ m: 0.5 }}
    />
  );

  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2 }}>
        <div>
          <Typography variant="h5" fontWeight={700} gutterBottom>
            مرکز حسابرسی
          </Typography>
          <Typography variant="body2" color="text.secondary">
            رخدادهای واقعی سامانه؛ محتوای حساس payloadها توسط سرور پوشانده شده است.
          </Typography>
        </div>
        {canExport && (
          <Button variant="outlined" onClick={downloadExport} disabled={exportState.busy}>
            خروجی CSV
          </Button>
        )}
      </Box>

      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, my: 2 }}>
        <TextField size="small" label="رخداد (action)" value={action} onChange={applyFilters(setAction)} sx={{ minWidth: 200 }} />
        <TextField size="small" label="نوع موجودیت" value={entityType} onChange={applyFilters(setEntityType)} sx={{ minWidth: 160 }} />
        <TextField size="small" label="عامل (user id)" value={actor} onChange={applyFilters(setActor)} sx={{ minWidth: 240 }} />
        <TextField size="small" type="datetime-local" label="از" value={from} onChange={(e) => { setPage(0); setFrom(e.target.value); }} InputLabelProps={{ shrink: true }} />
        <TextField size="small" type="datetime-local" label="تا" value={to} onChange={(e) => { setPage(0); setTo(e.target.value); }} InputLabelProps={{ shrink: true }} />
      </Box>

      {(action || entityType || actor || from || to) && (
        <Box sx={{ mb: 1 }}>
          {action && chip(`رخداد: ${action}`, () => setAction(""))}
          {entityType && chip(`موجودیت: ${entityType}`, () => setEntityType(""))}
          {actor && chip("عامل", () => setActor(""))}
          {from && chip("از", () => setFrom(""))}
          {to && chip("تا", () => setTo(""))}
        </Box>
      )}

      {exportState.error && <Alert severity="error" sx={{ mb: 2 }}>{exportState.error}</Alert>}
      {exportState.info && <Alert severity="success" sx={{ mb: 2 }}>{exportState.info}</Alert>}
      {isError && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={() => refetch()}>
              تلاش مجدد
            </Button>
          }
        >
          دریافت رخدادها ناموفق بود؛ لطفاً دوباره تلاش کنید.
        </Alert>
      )}

      <TableContainer>
        {isFetching && <LinearProgress aria-label="در حال بارگذاری" />}
        <Table size="small" aria-label="رخدادهای حسابرسی">
          <TableHead>
            <TableRow>
              <TableCell>زمان</TableCell>
              <TableCell>رخداد</TableCell>
              <TableCell>موجودیت</TableCell>
              <TableCell>نتیجه</TableCell>
              <TableCell>جزئیات</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isPending &&
              [0, 1, 2].map((i) => (
                <TableRow key={`s-${i}`}>
                  <TableCell colSpan={5}>…</TableCell>
                </TableRow>
              ))}
            {!isPending && !isError && items.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                    رخدادی با این معیارها ثبت نشده است.
                  </Typography>
                </TableCell>
              </TableRow>
            )}
            {!isPending &&
              items.map((row) => (
                <TableRow key={row.id} hover onClick={() => setSelected(row)} sx={{ cursor: "pointer" }}>
                  <TableCell>{new Date(row.created_at).toLocaleString("fa-IR")}</TableCell>
                  <TableCell dir="ltr" sx={{ textAlign: "right" }}>{row.action}</TableCell>
                  <TableCell>{row.entity_type}</TableCell>
                  <TableCell>
                    {row.result ? (
                      <Chip
                        size="small"
                        label={faResult[row.result] ?? row.result}
                        color={row.result === "denied" ? "error" : "success"}
                      />
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" dir="ltr">
                      {row.payload ? `${Object.keys(row.payload).length} فیلد` : "—"}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        component="div"
        count={data?.total ?? 0}
        page={page}
        onPageChange={(e, p) => setPage(p)}
        rowsPerPage={limit}
        onRowsPerPageChange={(e) => {
          setLimit(parseInt(e.target.value, 10));
          setPage(0);
        }}
        rowsPerPageOptions={[10, 20, 50, 100]}
        labelRowsPerPage="تعداد در صفحه"
      />

      <Drawer anchor="left" open={Boolean(selected)} onClose={() => setSelected(null)}>
        <Box sx={{ width: 420, p: 3 }} role="presentation">
          <Typography variant="h6" gutterBottom>
            جزئیات رخداد
          </Typography>
          {selected && (
            <>
              <Typography variant="body2" sx={{ mb: 1 }}>
                رخداد: <span dir="ltr">{selected.action}</span>
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                عامل: <span dir="ltr">{selected.performed_by}</span>
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                هدف: <span dir="ltr">{selected.entity_type}/{selected.entity_id}</span>
              </Typography>
              <Typography variant="body2" sx={{ mb: 2 }}>
                زمان: {new Date(selected.created_at).toLocaleString("fa-IR")}
              </Typography>
              <Typography variant="subtitle2" gutterBottom>
                payload (پوشانده‌شده توسط سرور)
              </Typography>
              <Box
                component="pre"
                dir="ltr"
                sx={{
                  fontSize: 12,
                  bgcolor: "action.hover",
                  p: 1.5,
                  borderRadius: 2,
                  overflowX: "auto",
                  whiteSpace: "pre-wrap",
                }}
              >
                {JSON.stringify(selected.payload, null, 2) ?? "—"}
              </Box>
            </>
          )}
        </Box>
      </Drawer>
    </Box>
  );
}
