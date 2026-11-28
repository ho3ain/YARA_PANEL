import { useState } from "react";
import {
  Box,
  Typography,
  TextField,
  Button,
  Card,
  CardContent,
  Alert,
  CircularProgress,
  Grid,
} from "@mui/material";
import { consultationApi } from "../../api/consultationApi";

export default function ClinicalRecordsPage() {
  const [recordId, setRecordId] = useState("");
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadRecord = async () => {
    if (!recordId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await consultationApi.getClinicalRecord(recordId);
      setRecord(data);
    } catch {
      setError("خطا در دریافت پرونده بالینی. دسترسی ممکن است محدود باشد.");
      setRecord(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        نظارت بر پرونده‌های بالینی
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        مشاهده متادیتای پرونده‌های بالینی جهت حاکمیت داده. دسترسی به محتوای تشخیصی بر اساس نقش و به صورت حسابرسی‌شده کنترل می‌شود.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1.5 }}>
            مشاهده پرونده بر اساس شناسه (Record ID)
          </Typography>
          <Box sx={{ display: "flex", gap: 1.5 }}>
            <TextField
              fullWidth
              size="small"
              value={recordId}
              onChange={(e) => setRecordId(e.target.value)}
              placeholder="شناسه پرونده بالینی را وارد کنید..."
            />
            <Button
              variant="contained"
              onClick={loadRecord}
              disabled={loading || !recordId}
              sx={{ minWidth: 100 }}
            >
              {loading ? <CircularProgress size={20} color="inherit" /> : "مشاهده"}
            </Button>
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
            توجه: هرگونه دسترسی به اطلاعات بالینی در لاگ‌های امنیتی ثبت می‌گردد.
          </Typography>
        </CardContent>
      </Card>

      {record && (
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" fontWeight={600} gutterBottom>
              متادیتای پرونده بالینی
            </Typography>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="text.secondary">شناسه رکورد:</Typography>
                <Typography variant="body1" fontWeight={600}>{record.record_id}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="text.secondary">وضعیت:</Typography>
                <Typography variant="body1" fontWeight={600}>{record.status}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="text.secondary">نسخه پرونده:</Typography>
                <Typography variant="body1" fontWeight={600}>{record.version}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="text.secondary">نقش نویسنده:</Typography>
                <Typography variant="body1" fontWeight={600}>{record.author_role}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="text.secondary">شناسه کیس مشاوره:</Typography>
                <Typography variant="body1" fontWeight={600}>{record.service_case_id}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="text.secondary">تاریخ ایجاد:</Typography>
                <Typography variant="body1" fontWeight={600}>
                  {new Date(record.created_at).toLocaleDateString("fa-IR")}
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      {!record && !loading && (
        <Box sx={{ textAlign: "center", py: 6, color: "text.secondary" }}>
          <Typography variant="body2">
            پرونده‌ای انتخاب نشده است. لطفاً شناسه رکورد را برای مشاهده متادیتا وارد کنید.
          </Typography>
        </Box>
      )}
    </Box>
  );
}
