import { useState } from "react";
import { useNavigate } from "react-router";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import MenuItem from "@mui/material/MenuItem";
import Pagination from "@mui/material/Pagination";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import { useAdminArticles, useAdminTopics } from "../../../api/hooks";

/** The EXACT backend status enum (content-status.enum.ts) — nothing invented. */
export const ARTICLE_STATUSES = [
  "DRAFT",
  "READY_FOR_REVIEW",
  "APPROVED",
  "SCHEDULED",
  "PUBLISHED",
  "ARCHIVED",
];

const STATUS_LABELS = {
  DRAFT: "پیش‌نویس",
  READY_FOR_REVIEW: "در انتظار بازبینی",
  APPROVED: "تأییدشده",
  SCHEDULED: "زمان‌بندی‌شده",
  PUBLISHED: "منتشرشده",
  ARCHIVED: "بایگانی",
};

const STATUS_COLORS = {
  DRAFT: "default",
  READY_FOR_REVIEW: "warning",
  APPROVED: "info",
  SCHEDULED: "secondary",
  PUBLISHED: "success",
  ARCHIVED: "default",
};

const PAGE_SIZE = 20;

/**
 * OPS-090 — the canonical admin article list (`/admin/content`).
 *
 * All filters/pagination are SERVER-side (the backend list contract supports
 * status/topic/language/search/sort/page/limit) — the panel never filters a
 * large dataset in the browser. Authorization is server-side (@Roles(ADMIN));
 * a 403 is rendered truthfully as its own state.
 */
export default function AdminArticlesPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState("");
  const [topicId, setTopicId] = useState("");
  const [language, setLanguage] = useState("");
  const [page, setPage] = useState(1);

  const topics = useAdminTopics();
  const articles = useAdminArticles({
    page,
    limit: PAGE_SIZE,
    ...(status ? { status } : {}),
    ...(topicId ? { topicId } : {}),
    ...(language ? { language } : {}),
  });

  const items = Array.isArray(articles.data?.items) ? articles.data.items : [];
  const total = Number(articles.data?.total ?? 0);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const topicOptions = Array.isArray(topics.data) ? topics.data : [];
  const status403 = articles.isError
    ? articles.error?.status ?? articles.error?.response?.status
    : null;

  if (articles.isPending) {
    return (
      <Box sx={{ display: "grid", placeItems: "center", py: 10 }}>
        <CircularProgress aria-label="در حال دریافت مقاله‌ها" />
      </Box>
    );
  }

  if (articles.isError) {
    return (
      <Box sx={{ p: { xs: 2, md: 3 } }}>
        <Alert severity={status403 === 403 ? "warning" : "error"}>
          <Typography variant="subtitle1" fontWeight={700}>
            {status403 === 403
              ? "دسترسی به مدیریت محتوا ندارید"
              : "خطا در دریافت فهرست مقاله‌ها"}
          </Typography>
          <Typography variant="body2">
            {status403 === 403
              ? "این بخش فقط برای مدیر سامانه فعال است."
              : "دوباره تلاش کنید."}
          </Typography>
        </Alert>
        {status403 !== 403 ? (
          <Button
            variant="contained"
            sx={{ mt: 2 }}
            onClick={() => articles.refetch()}
          >
            تلاش دوباره
          </Button>
        ) : null}
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ mb: 2, flexWrap: "wrap", gap: 1 }}
      >
        <Typography variant="h5" fontWeight={700}>
          مدیریت مقاله‌ها
        </Typography>
        <Typography variant="body2" color="text.secondary">
          مجموع: {total.toLocaleString("fa-IR")} مقاله
        </Typography>
      </Stack>

      <Paper sx={{ p: 2, mb: 2 }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
          <TextField
            select
            fullWidth
            label="وضعیت"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <MenuItem value="">همه</MenuItem>
            {ARTICLE_STATUSES.map((s) => (
              <MenuItem key={s} value={s}>
                {STATUS_LABELS[s]}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            fullWidth
            label="موضوع"
            value={topicId}
            onChange={(e) => {
              setTopicId(e.target.value);
              setPage(1);
            }}
          >
            <MenuItem value="">همه</MenuItem>
            {topicOptions.map((topic) => (
              <MenuItem key={topic.id} value={topic.id}>
                {topic.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            fullWidth
            label="زبان"
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              setPage(1);
            }}
          >
            <MenuItem value="">همه</MenuItem>
            <MenuItem value="fa">فارسی</MenuItem>
            <MenuItem value="en">انگلیسی</MenuItem>
          </TextField>
        </Stack>
      </Paper>

      {items.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: "center" }}>
          <Typography variant="h6" gutterBottom>
            مقاله‌ای با این فیلترها یافت نشد
          </Typography>
          <Typography variant="body2" color="text.secondary">
            فیلترها را تغییر دهید یا اولین مقاله را از دکمهٔ «مقالهٔ جدید» بسازید.
          </Typography>
          <Button
            variant="contained"
            sx={{ mt: 2 }}
            onClick={() => navigate("/admin/content/new")}
          >
            مقالهٔ جدید
          </Button>
        </Paper>
      ) : (
        <>
          <TableContainer component={Paper}>
            <Table size="small" aria-label="فهرست مقاله‌ها">
              <TableHead>
                <TableRow>
                  <TableCell>عنوان</TableCell>
                  <TableCell>وضعیت</TableCell>
                  <TableCell>زبان</TableCell>
                  <TableCell align="left"> </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((article) => (
                  <TableRow
                    key={article.id}
                    hover
                    onClick={() => navigate(`/admin/content/articles/${article.id}`)}
                    sx={{ cursor: "pointer" }}
                  >
                    <TableCell>{article.title}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        color={STATUS_COLORS[article.status] ?? "default"}
                        label={STATUS_LABELS[article.status] ?? article.status}
                      />
                    </TableCell>
                    <TableCell>
                      {article.language === "fa" ? "فارسی" : article.language}
                    </TableCell>
                    <TableCell align="left">
                      <Button size="small">ویرایش</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {pageCount > 1 ? (
            <Stack alignItems="center" sx={{ mt: 2 }}>
              <Pagination
                count={pageCount}
                page={page}
                onChange={(_, next) => setPage(next)}
                color="primary"
              />
            </Stack>
          ) : null}
        </>
      )}
    </Box>
  );
}
