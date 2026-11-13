import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Alert,
  Box,
  Button,
  Chip,
  LinearProgress,
  MenuItem,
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

import { usePermission } from "../../auth/access";
import { listDataSharingAudit } from "../../api/dataSharingApi";

export default function DataSharingAuditPage() {
  const allowed = usePermission("data_sharing.governance.read");
  const [caseIdFilter, setCaseIdFilter] = useState("");
  const [decisionFilter, setDecisionFilter] = useState("");

  const auditQuery = useQuery({
    queryKey: ["data-sharing-audit", caseIdFilter, decisionFilter],
    queryFn: () =>
      listDataSharingAudit({
        ...(caseIdFilter.trim() ? { case_id: caseIdFilter.trim() } : {}),
        ...(decisionFilter ? { decision: decisionFilter } : {}),
        limit: 100,
      }),
    enabled: allowed,
    retry: false,
  });

  if (!allowed) {
    return <Alert severity="error">مجوز مشاهده ممیزی اشتراک‌گذاری داده بالینی را ندارید.</Alert>;
  }

  const rawLogs = Array.isArray(auditQuery.data)
    ? auditQuery.data
    : (auditQuery.data?.logs ?? []);
  const filteredLogs = decisionFilter
    ? rawLogs.filter((row) => row.decision === decisionFilter)
    : rawLogs;

  return (
    <Box dir="rtl" sx={{ p: { xs: 1, md: 3 } }}>
      <Typography component="h1" variant="h5" gutterBottom>
        حاکمیت دسترسی و ممیزی اشتراک‌گذاری داده بالینی
      </Typography>
      <Alert severity="info" sx={{ mb: 2 }}>
        تمامی درخواست‌های دسترسی، رضایت‌های صریح بیمار، دسترسی به خلاصه پایبندی دارویی و لغو فوری دسترسی در جدول تغییرناپذیر حسابرسی ثبت می‌شوند.
      </Alert>

      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems="center">
          <TextField
            label="شناسه پرونده مشاوره (case_id)"
            size="small"
            value={caseIdFilter}
            onChange={(e) => setCaseIdFilter(e.target.value)}
            sx={{ minWidth: 280 }}
          />
          <TextField
            label="تصمیم امنیتی"
            select
            size="small"
            value={decisionFilter}
            onChange={(e) => setDecisionFilter(e.target.value)}
            sx={{ minWidth: 180 }}
          >
            <MenuItem value="">همه</MenuItem>
            <MenuItem value="ALLOW">ALLOW (مجاز)</MenuItem>
            <MenuItem value="DENY">DENY (مسدود / لغوشده)</MenuItem>
          </TextField>
          <Button variant="outlined" onClick={() => auditQuery.refetch()}>
            به‌روزرسانی
          </Button>
        </Stack>
      </Paper>

      {auditQuery.isFetching && <LinearProgress sx={{ mb: 2 }} />}
      {auditQuery.isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          خطا در دریافت گزارش ممیزی اشتراک‌گذاری داده.
        </Alert>
      )}

      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>زمان ثبت</TableCell>
              <TableCell>پرونده</TableCell>
              <TableCell>عملیات</TableCell>
              <TableCell>حوزه داده</TableCell>
              <TableCell>تصمیم</TableCell>
              <TableCell>نقش و کاربر</TableCell>
              <TableCell>دلیل / جزئیات</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredLogs.map((row) => (
              <TableRow key={row.log_id}>
                <TableCell>{row.created_at ? new Date(row.created_at).toLocaleString("fa-IR") : "—"}</TableCell>
                <TableCell>{row.case_id}</TableCell>
                <TableCell>{row.action}</TableCell>
                <TableCell>{row.data_type || "—"}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    color={row.decision === "ALLOW" ? "success" : "error"}
                    label={row.decision}
                  />
                </TableCell>
                <TableCell>{row.actor_role} ({row.actor_user_id})</TableCell>
                <TableCell>{row.reason_code || row.reason || "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
