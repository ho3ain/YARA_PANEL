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

export default function ReferralsPage() {
  const [caseId, setCaseId] = useState("");
  const [referralData, setReferralData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadReferrals = async () => {
    if (!caseId) return;
    setLoading(true);
    setError(null);
    try {
      setReferralData({
        case_id: caseId,
        message: "فهرست ارجاعات برای این پرونده در حال حاضر از طریق API در دسترس است.",
      });
    } catch {
      setError("خطا در بارگذاری ارجاعات");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        نظارت بر ارجاعات بین‌متخصصی
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        مدیریت و نظارت بر چرخه ارجاع بیمار میان پزشکان و داروسازان: ثبت، رضایت بیمار، انتقال، پذیرش و تکمیل.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1.5 }}>
            مشاهده ارجاعات بر اساس شناسه پرونده (Case ID)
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
              onClick={loadReferrals}
              disabled={loading || !caseId}
              sx={{ minWidth: 100 }}
            >
              {loading ? <CircularProgress size={20} color="inherit" /> : "مشاهده"}
            </Button>
          </Box>
        </CardContent>
      </Card>

      {referralData && (
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" fontWeight={600} gutterBottom>
              اطلاعات ارجاع پرونده
            </Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              {referralData.message}
            </Typography>
            <Typography variant="subtitle2" fontWeight={600} sx={{ mt: 2, mb: 1 }}>
              چرخه حیات ارجاع (Referral Lifecycle)
            </Typography>
            <List dense>
              <ListItem>
                <ListItemText primary="۱. پیش‌نویس (DRAFT) — ایجاد توسط ارائه‌دهنده اولیه" />
              </ListItem>
              <ListItem>
                <ListItemText primary="۲. در انتظار رضایت (PENDING_CONSENT) — منتظر تأیید بیمار" />
              </ListItem>
              <ListItem>
                <ListItemText primary="۳. آماده انتقال (READY_FOR_TRANSFER) — رضایت اخذ شده" />
              </ListItem>
              <ListItem>
                <ListItemText primary="۴. ارسال‌شده (SENT) — منتقل‌شده به متخصص مقصد" />
              </ListItem>
              <ListItem>
                <ListItemText primary="۵. پذیرفته‌شده (ACCEPTED) — توسط پزشک/داروساز مقصد" />
              </ListItem>
              <ListItem>
                <ListItemText primary="۶. تکمیل‌شده (COMPLETED) — نتیجه ثبت و پرونده بسته شد" />
              </ListItem>
            </List>
          </CardContent>
        </Card>
      )}

      {!referralData && !loading && (
        <Box sx={{ textAlign: "center", py: 6, color: "text.secondary" }}>
          <Typography variant="body2">
            پرونده‌ای انتخاب نشده است. لطفاً شناسه پرونده را برای بررسی ارجاع وارد نمایید.
          </Typography>
        </Box>
      )}
    </Box>
  );
}
