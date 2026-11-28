import { useState, useEffect } from "react";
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

export default function Phase5ConsultationOperationsPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedCaseId, setSelectedCaseId] = useState("");
  const [sessionData, setSessionData] = useState(null);

  useEffect(() => {
    //
  }, []);

  const loadSession = async (caseId) => {
    if (!caseId) return;
    setLoading(true);
    try {
      const data = await consultationApi.getSession(caseId);
      setSessionData(data);
    } catch {
      setError("خطا در بارگذاری اطلاعات جلسه مشاوره");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        مدیریت و پایش جلسات مشاوره
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        نظارت بر وضعیت جلسات، مکالمات و تماس‌ها. محتوای پیام‌ها به دلایل حفظ حریم خصوصی نمایش داده نمی‌شود.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1.5 }}>
            مشاهده جلسه بر اساس شناسه پرونده (Case ID)
          </Typography>
          <Box sx={{ display: "flex", gap: 1.5 }}>
            <TextField
              fullWidth
              size="small"
              value={selectedCaseId}
              onChange={(e) => setSelectedCaseId(e.target.value)}
              placeholder="شناسه پرونده را وارد کنید..."
            />
            <Button
              variant="contained"
              onClick={() => loadSession(selectedCaseId)}
              disabled={loading || !selectedCaseId}
              sx={{ minWidth: 100 }}
            >
              {loading ? <CircularProgress size={20} color="inherit" /> : "مشاهده"}
            </Button>
          </Box>
        </CardContent>
      </Card>

      {sessionData && (
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" fontWeight={600} gutterBottom>
              جزئیات جلسه مشاوره
            </Typography>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="text.secondary">شناسه پرونده:</Typography>
                <Typography variant="body1" fontWeight={600}>{sessionData.case_id}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="text.secondary">وضعیت جلسه:</Typography>
                <Typography variant="body1" fontWeight={600}>{sessionData.status}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="text.secondary">کاربر بیمار:</Typography>
                <Typography variant="body1" fontWeight={600}>{sessionData.patient_user_id || "نامشخص"}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="text.secondary">پزشک معالج:</Typography>
                <Typography variant="body1" fontWeight={600}>{sessionData.assigned_provider_user_id || "نامشخص"}</Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      {!sessionData && !loading && (
        <Box sx={{ textAlign: "center", py: 6, color: "text.secondary" }}>
          <Typography variant="body2">
            جلسه‌ای انتخاب نشده است. لطفاً شناسه پرونده را جهت بررسی وضعیت وارد کنید.
          </Typography>
        </Box>
      )}
    </Box>
  );
}
