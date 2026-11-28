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
  List,
  ListItem,
  ListItemText,
} from "@mui/material";

export default function ConsultationAuditPage() {
  const [entityId, setEntityId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadAudit = async () => {
    if (!entityId) return;
    setLoading(true);
    setError(null);
    try {
      // Load audit logs
    } catch {
      setError("خطا در بارگذاری لاگ‌های حسابرسی");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        حسابرسی امنیتی مشاوره‌ها (Consultation Audit)
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        مشاهده لاگ‌های حسابرسی عملیات مشاوره. تمامی اقدامات حساس بالینی و ارتباطی در سامانه ثبت می‌گردند.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1.5 }}>
            مشاهده لاگ بر اساس شناسه موجودیت (Entity ID)
          </Typography>
          <Box sx={{ display: "flex", gap: 1.5 }}>
            <TextField
              fullWidth
              size="small"
              value={entityId}
              onChange={(e) => setEntityId(e.target.value)}
              placeholder="شناسه رکورد، پیام، تماس یا پرونده را وارد کنید..."
            />
            <Button
              variant="contained"
              onClick={loadAudit}
              disabled={loading || !entityId}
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
            دامنه عملیات تحت حسابرسی
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <Typography variant="subtitle2" fontWeight={600} color="primary" sx={{ mt: 1 }}>
                پرونده‌های بالینی
              </Typography>
              <List dense>
                <ListItem><ListItemText primary="ثبت رکورد بالینی (clinical_record.created)" /></ListItem>
                <ListItem><ListItemText primary="ویرایش رکورد (clinical_record.updated)" /></ListItem>
                <ListItem><ListItemText primary="نهایی‌سازی رکورد (clinical_record.finalized)" /></ListItem>
                <ListItem><ListItemText primary="ثبت یافته‌های تشخیصی (clinical_finding.created)" /></ListItem>
              </List>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="subtitle2" fontWeight={600} color="primary" sx={{ mt: 1 }}>
                ارتباطات و پیام‌ها
              </Typography>
              <List dense>
                <ListItem><ListItemText primary="ارسال پیام (message.sent)" /></ListItem>
                <ListItem><ListItemText primary="مشاهده پیام (message.read)" /></ListItem>
                <ListItem><ListItemText primary="بارگذاری پیوست پزشکی (attachment.uploaded)" /></ListItem>
                <ListItem><ListItemText primary="پایان تماس و جلسه (call.ended)" /></ListItem>
              </List>
            </Grid>
          </Grid>
        </CardContent>
      </Card>
    </Box>
  );
}
