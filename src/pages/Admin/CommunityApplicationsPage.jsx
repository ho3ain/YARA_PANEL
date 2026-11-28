import { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Chip,
  Stack,
} from "@mui/material";
import { communityApi } from "../../api/communityApi";

export default function CommunityApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [rejectModal, setRejectModal] = useState({ open: false, communityId: null, reason: "" });

  const loadApplications = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await communityApi.listPendingApplications({ limit: 50 });
      setApplications(res.data?.data?.items || res.data?.items || []);
    } catch {
      setError("خطا در بارگذاری صف درخواست‌های ایجاد جامعه");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
  }, []);

  const handleApprove = async (communityId) => {
    setActionLoading(true);
    try {
      await communityApi.reviewCommunity(communityId, { decision: "APPROVE" });
      await loadApplications();
    } catch {
      setError("خطا در تأیید جامعه سلامت");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectModal.communityId) return;
    setActionLoading(true);
    try {
      await communityApi.reviewCommunity(rejectModal.communityId, {
        decision: "REJECT",
        reason: rejectModal.reason || "درخواست توسط تیم نظارت رد شد",
      });
      setRejectModal({ open: false, communityId: null, reason: "" });
      await loadApplications();
    } catch {
      setError("خطا در رد درخواست جامعه");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <Box sx={{ p: 3, maxWidth: 1200 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        درخواست‌های ایجاد جامعه پزشکان
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        بررسی و حاکمیت بر درخواست‌های ایجاد جامعه جدید توسط پزشکان پیش از انتشار عمومی.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress />
        </Box>
      ) : applications.length === 0 ? (
        <Card variant="outlined" sx={{ textAlign: "center", py: 6 }}>
          <Typography variant="body2" color="text.secondary">
            درخواست جدیدی در صف بررسی وجود ندارد.
          </Typography>
        </Card>
      ) : (
        <Stack spacing={2}>
          {applications.map((app) => (
            <Card key={app.community_id} variant="outlined">
              <CardContent sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="h6" fontWeight={600} gutterBottom>
                    {app.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" paragraph>
                    {app.description || "بدون توضیحات"}
                  </Typography>
                  <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                    <Chip size="small" label={`دسته: ${app.category}`} />
                    <Chip size="small" label={`دسترسی: ${app.access_mode}`} variant="outlined" />
                    <Chip
                      size="small"
                      label={`تاریخ ثبت: ${new Date(app.submitted_at || app.created_at).toLocaleDateString("fa-IR")}`}
                    />
                  </Box>
                </Box>

                <Box sx={{ display: "flex", gap: 1, ms: 2 }}>
                  <Button
                    variant="contained"
                    color="success"
                    size="small"
                    onClick={() => handleApprove(app.community_id)}
                    disabled={actionLoading}
                  >
                    تأیید
                  </Button>
                  <Button
                    variant="outlined"
                    color="error"
                    size="small"
                    onClick={() => setRejectModal({ open: true, communityId: app.community_id, reason: "" })}
                    disabled={actionLoading}
                  >
                    رد درخواست
                  </Button>
                </Box>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}

      {/* Reject Modal */}
      <Dialog open={rejectModal.open} onClose={() => setRejectModal({ open: false, communityId: null, reason: "" })}>
        <DialogTitle>رد درخواست ایجاد جامعه</DialogTitle>
        <DialogContent sx={{ minWidth: 400, pt: 2 }}>
          <TextField
            fullWidth
            multiline
            rows={3}
            label="علت رد درخواست"
            value={rejectModal.reason}
            onChange={(e) => setRejectModal({ ...rejectModal, reason: e.target.value })}
            placeholder="دلیل رد را جهت اطلاع پزشک متقاضی بنویسید..."
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectModal({ open: false, communityId: null, reason: "" })}>
            انصراف
          </Button>
          <Button color="error" variant="contained" onClick={handleReject} disabled={actionLoading}>
            تأیید و ارسال رد
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
