import { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Select,
  MenuItem,
  Button,
  Card,
  CardContent,
  Chip,
  Alert,
  CircularProgress,
  Stack,
  FormControl,
  InputLabel,
} from "@mui/material";
import { communityApi } from "../../api/communityApi";

export default function CommunityReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("SUBMITTED");
  const [error, setError] = useState(null);

  const loadReports = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await communityApi.listAllReports({
        status: statusFilter || undefined,
        limit: 50,
      });
      setReports(res.data?.data?.items || res.data?.items || []);
    } catch {
      setError("خطا در بارگذاری گزارش‌های تخلف جامعه.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [statusFilter]);

  const handleResolve = async (reportId, status, resolutionReason) => {
    try {
      await communityApi.resolveReport(reportId, {
        status,
        resolution_reason: resolutionReason,
      });
      await loadReports();
    } catch {
      setError("خطا در تعیین تکلیف گزارش.");
    }
  };

  return (
    <Box sx={{ p: 3, maxWidth: 1200 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        صف بررسی گزارش‌های تخلف جامعه
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        تریاژ و رسیدگی به گزارش‌های اطلاعات نادرست پزشکی، محتوای غیراخلاقی و نقض قوانین در جوامع یارا.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Filter toolbar */}
      <Box sx={{ display: "flex", gap: 2, mb: 3, alignItems: "center" }}>
        <FormControl size="small" sx={{ minWidth: 200 }}>
          <InputLabel>فیلتر وضعیت</InputLabel>
          <Select
            value={statusFilter}
            label="فیلتر وضعیت"
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <MenuItem value="">همه گزارش‌ها</MenuItem>
            <MenuItem value="SUBMITTED">در انتظار بررسی (SUBMITTED)</MenuItem>
            <MenuItem value="TRIAGED">تریاژشده (TRIAGED)</MenuItem>
            <MenuItem value="UNDER_REVIEW">در حال بررسی (UNDER_REVIEW)</MenuItem>
            <MenuItem value="ACTIONED">اقدام‌شده (ACTIONED)</MenuItem>
            <MenuItem value="REJECTED">ردشده (REJECTED)</MenuItem>
            <MenuItem value="CLOSED">بسته‌شده (CLOSED)</MenuItem>
          </Select>
        </FormControl>

        <Button variant="outlined" onClick={loadReports}>
          به‌روزرسانی
        </Button>
      </Box>

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress />
        </Box>
      ) : reports.length === 0 ? (
        <Card variant="outlined" sx={{ textAlign: "center", py: 6 }}>
          <Typography variant="body2" color="text.secondary">
            گزارشی با این فیلتر یافت نشد.
          </Typography>
        </Card>
      ) : (
        <Stack spacing={2}>
          {reports.map((r) => (
            <Card key={r.report_id} variant="outlined">
              <CardContent sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <Box sx={{ flex: 1 }}>
                  <Box sx={{ display: "flex", gap: 1, alignItems: "center", mb: 1, flexWrap: "wrap" }}>
                    <Chip label={r.violation_category} color="error" size="small" />
                    <Typography variant="caption" color="text.secondary">
                      هدف: {r.target_type} ({r.target_id.slice(0, 8)})
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      جامعه: {r.community_name || r.community_id}
                    </Typography>
                  </Box>

                  {r.description && (
                    <Typography variant="body2" paragraph sx={{ mb: 1 }}>
                      {r.description}
                    </Typography>
                  )}

                  <Typography variant="caption" color="text.secondary">
                    تاریخ ثبت: {new Date(r.created_at).toLocaleDateString("fa-IR")}
                  </Typography>
                </Box>

                {(r.status === "SUBMITTED" || r.status === "UNDER_REVIEW") && (
                  <Box sx={{ display: "flex", gap: 1, ms: 2 }}>
                    <Button
                      variant="contained"
                      color="success"
                      size="small"
                      onClick={() => handleResolve(r.report_id, "ACTIONED", "اقدام انضباطی اعمال شد")}
                    >
                      تأیید و اقدام
                    </Button>
                    <Button
                      variant="outlined"
                      color="inherit"
                      size="small"
                      onClick={() => handleResolve(r.report_id, "REJECTED", "تخلفی احراز نشد")}
                    >
                      رد گزارش
                    </Button>
                  </Box>
                )}
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}
    </Box>
  );
}
