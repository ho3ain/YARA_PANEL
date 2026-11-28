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
  List,
  ListItem,
  ListItemText,
} from "@mui/material";

export default function FollowUpsPage() {
  const [caseId, setCaseId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadFollowUps = async () => {
    if (!caseId) return;
    setLoading(true);
    setError(null);
    try {
      // Load follow ups
    } catch {
      setError("خطا در بارگذاری پیگیری‌ها");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        نظارت بر پیگیری‌های درمان (Follow-ups)
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        نظارت بر وضعیت پیگیری‌های بالینی: برنامه‌ریزی‌شده، در انتظار، تکمیل‌شده و لغوشده.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1.5 }}>
            مشاهده پیگیری‌ها بر اساس شناسه پرونده
          </Typography>
          <Box sx={{ display: "flex", gap: 1.5 }}>
            <TextField
              fullWidth
              size="small"
              value={caseId}
              onChange={(e) => setCaseId(e.target.value)}
              placeholder="شناسه پرونده را وارد کنید..."
            />
            <Button
              variant="contained"
              onClick={loadFollowUps}
              disabled={loading || !caseId}
              sx={{ minWidth: 100 }}
            >
              {loading ? <CircularProgress size={20} color="inherit" /> : "مشاهده"}
            </Button>
          </Box>
        </CardContent>
      </Card>

      <Card variant="outlined">
        <CardContent>
          <Typography variant="h6" fontWeight={600} gutterBottom>
            انواع پیگیری‌های بالینی
          </Typography>
          <List dense>
            <ListItem>
              <ListItemText
                primary="توصیه پزشکی (RECOMMENDATION)"
                secondary="توصیه پزشک جهت پیگیری وضعیت بیمار پس از دوره درمان"
              />
            </ListItem>
            <ListItem>
              <ListItemText
                primary="یادآور مراجعه (REMINDER)"
                secondary="یادآوری خودکار به بیمار جهت مراجعه مجدد یا آزمایش"
              />
            </ListItem>
            <ListItem>
              <ListItemText
                primary="بررسی وضعیت (STATUS_CHECK)"
                secondary="ارزیابی وضعیت سلامت بیمار در زمان مشخص‌شده"
              />
            </ListItem>
            <ListItem>
              <ListItemText
                primary="درخواست مشاوره جدید (NEW_CONSULTATION_REQUEST)"
                secondary="درخواست جلسه مشاوره تخصصی تکمیلی"
              />
            </ListItem>
          </List>
        </CardContent>
      </Card>
    </Box>
  );
}
