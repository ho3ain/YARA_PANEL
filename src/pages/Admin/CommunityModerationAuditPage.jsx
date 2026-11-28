import { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Alert,
  CircularProgress,
  Chip,
  Button,
} from "@mui/material";
import { communityApi } from "../../api/communityApi";

export default function CommunityModerationAuditPage() {
  const [tab, setTab] = useState(0);
  const [actions, setActions] = useState([]);
  const [appeals, setAppeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      if (tab === 0) {
        const res = await communityApi.listModerationActions({ limit: 50 });
        setActions(res.data?.data?.items || res.data?.items || []);
      } else {
        const res = await communityApi.listAppeals({ limit: 50 });
        setAppeals(res.data?.data?.items || res.data?.items || []);
      }
    } catch {
      setError("خطا در بارگذاری تاریخچه نظارت و اعتراضات.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [tab]);

  const handleReviewAppeal = async (appealId, decision) => {
    try {
      await communityApi.reviewAppeal(appealId, {
        decision,
        decision_reason: `بررسی اعتراض توسط کمیته نظارت بالینی: ${decision}`,
      });
      await loadData();
    } catch {
      setError("خطا در ثبت تصمیم اعتراض.");
    }
  };

  return (
    <Box sx={{ p: 3, maxWidth: 1200 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        لاگ نظارت و رسیدگی به اعتراضات جامعه
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        ثبت و بازبینی اقدامات انضباطی، اخطارها، حذف محتوا و اعتراضات کاربران.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Tabs value={tab} onChange={(_, val) => setTab(val)} sx={{ mb: 3 }}>
        <Tab label="لاگ اقدامات نظارتی" />
        <Tab label="صف اعتراضات کاربران" />
      </Tabs>

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress />
        </Box>
      ) : tab === 0 ? (
        actions.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", py: 6 }}>
            اقدام نظارتی جدیدی ثبت نشده است.
          </Typography>
        ) : (
          <TableContainer component={Paper} variant="outlined">
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>نوع اقدام</TableCell>
                  <TableCell>هدف</TableCell>
                  <TableCell>علت</TableCell>
                  <TableCell>جامعه</TableCell>
                  <TableCell>تاریخ</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {actions.map((a) => (
                  <TableRow key={a.action_id}>
                    <TableCell>
                      <Chip label={a.action_type} color="error" size="small" />
                    </TableCell>
                    <TableCell>{a.target_type}</TableCell>
                    <TableCell>{a.reason}</TableCell>
                    <TableCell>{a.community_name || a.community_id}</TableCell>
                    <TableCell sx={{ color: "text.secondary" }}>
                      {new Date(a.created_at).toLocaleDateString("fa-IR")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )
      ) : appeals.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", py: 6 }}>
          اعتراض معلقی در صف بررسی وجود ندارد.
        </Typography>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>شناسه اعتراض</TableCell>
                <TableCell>کاربر متقاضی</TableCell>
                <TableCell>علت اعتراض</TableCell>
                <TableCell>وضعیت</TableCell>
                <TableCell align="center">اقدام</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {appeals.map((app) => (
                <TableRow key={app.appeal_id}>
                  <TableCell>{app.appeal_id.slice(0, 8)}</TableCell>
                  <TableCell>{app.user_name || app.user_id}</TableCell>
                  <TableCell>{app.appeal_statement}</TableCell>
                  <TableCell>
                    <Chip label={app.status} size="small" />
                  </TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: "flex", gap: 1, justifyContent: "center" }}>
                      <Button
                        size="small"
                        color="success"
                        variant="contained"
                        onClick={() => handleReviewAppeal(app.appeal_id, "UPHELD")}
                      >
                        تأیید اعتراض
                      </Button>
                      <Button
                        size="small"
                        color="error"
                        variant="outlined"
                        onClick={() => handleReviewAppeal(app.appeal_id, "DISMISSED")}
                      >
                        رد اعتراض
                      </Button>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
}
