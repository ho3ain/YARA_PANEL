import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Chip,
  LinearProgress,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Paper,
  TablePagination,
  TextField,
  Typography,
} from "@mui/material";

import { useContentArticles } from "../../api/hooks";

/**
 * OPS-050 — the panel FAQ / canned-response surface.
 *
 * Source of truth: the CONTENT platform (OPS-004 decision #10 — KB is a
 * content type; there is NO parallel FAQ storage). Everything here is real:
 * server-backed `q` search, server-side pagination, published articles only.
 *
 * States are truthful and distinct:
 *  - loading skeleton + progress; empty ("یافت نشد"); error with retry;
 *  - 403 renders «مجاز نیستید» — the locked content reader roles
 *    (PATIENT/CAREGIVER/ADMIN) exclude role `support`; this is a PERMISSION
 *    state, never rendered as an empty list (admin-role users read fine).
 *
 * Insert mode (opened from the OPS-052 composer via router state
 * `{ faqInsert: { returnTo } }`): choosing an entry navigates BACK with the
 * selected text — it NEVER sends a reply and never creates a message; the
 * composer owns the insertion and stays fully user-controlled.
 */

const PAGE_LIMIT = 10;

export default function FaqPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const insertTarget = location.state?.faqInsert ?? null;

  const [page, setPage] = useState(0); // MUI 0-based → server 1-based
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");

  const { data, isPending, isFetching, isError, error, refetch } =
    useContentArticles({ q: q || undefined, page: page + 1, limit: PAGE_LIMIT });

  const rows = Array.isArray(data?.items) ? data.items : [];
  const total = typeof data?.total === "number" ? data.total : 0;
  const isForbidden = isError && error?.status === 403;

  const insertIntoReply = (article) => {
    if (!insertTarget?.returnTo) return;
    navigate(insertTarget.returnTo, {
      state: {
        faqInserted: {
          id: article.id,
          title: article.title,
          // The real content returned by the API — nothing is invented here.
          text: article.summary ?? "",
        },
      },
      replace: true,
    });
  };

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        پرسش‌های متداول و پاسخ‌های آماده
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        منبع: محتوای منتشرشدهٔ پلتفرم (پلتفرم محتوا؛ بدون فهرست داخلی). جست‌وجو و
        صفحه‌بندی سمت سرور انجام می‌شود.
      </Typography>

      {insertTarget && (
        <Alert severity="info" sx={{ mb: 2 }}>
          حالت درج در پاسخ فعال است — با انتخاب یک مورد، متن آن به پاسخ‌نویس
          بازمی‌گردد؛ هیچ پیامی به‌طور خودکار ارسال نمی‌شود.
        </Alert>
      )}

      <Box
        component="form"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(0);
          setQ(qInput.trim());
        }}
        sx={{ display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center", mb: 2 }}
      >
        <TextField
          size="small"
          label="جست‌وجو در پرسش‌ها"
          value={qInput}
          onChange={(e) => setQInput(e.target.value)}
          sx={{ minWidth: 260 }}
          inputProps={{ "aria-label": "جست‌وجو در پرسش‌های متداول" }}
        />
        <Button type="submit" variant="contained">
          جست‌وجو
        </Button>
      </Box>

      {isError && !isForbidden && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={() => refetch()}>
              تلاش مجدد
            </Button>
          }
        >
          دریافت پرسش‌های متداول ناموفق بود؛ لطفاً دوباره تلاش کنید.
        </Alert>
      )}

      {isForbidden && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          مجاز نیستید — نقش شما به محتوای منتشرشدهٔ پلتفرم دسترسی ندارد. این یک
          محدودیت دسترسی است، نه فقدان محتوا.
        </Alert>
      )}

      <Paper sx={{ position: "relative" }}>
        {isFetching && <LinearProgress aria-label="در حال بارگذاری" />}
        <List aria-label="فهرست پرسش‌های متداول">
          {isPending &&
            [0, 1, 2].map((i) => (
              <ListItem key={`skeleton-${i}`} divider>
                <ListItemText primary="…" secondary="…" />
              </ListItem>
            ))}

          {!isPending && !isError && rows.length === 0 && (
            <ListItem>
              <ListItemText
                primary="موردی یافت نشد."
                secondary={
                  q ? `نتیجه‌ای برای «${q}» در محتوای منتشرشده نیست.` : undefined
                }
                slotProps={{
                  primary: { sx: { color: "text.secondary", py: 2 } },
                }}
              />
            </ListItem>
          )}

          {!isPending &&
            !isError &&
            rows.map((article) => {
              const primary = (
                <Typography component="span" variant="body1" fontWeight={600}>
                  {article.title}
                </Typography>
              );
              const secondary = (
                <>
                  {article.summary}
                  <Box component="span" sx={{ display: "block", mt: 0.5 }}>
                    {article.topic?.name && (
                      <Chip
                        size="small"
                        label={article.topic.name}
                        sx={{ mr: 1 }}
                      />
                    )}
                    {typeof article.reading_minutes === "number" && (
                      <Chip
                        size="small"
                        variant="outlined"
                        label={`${article.reading_minutes} دقیقه مطالعه`}
                      />
                    )}
                  </Box>
                </>
              );
              return insertTarget ? (
                <ListItem key={article.id} divider disablePadding>
                  <ListItemButton
                    onClick={() => insertIntoReply(article)}
                    aria-label={`درج «${article.title}» در پاسخ`}
                  >
                    <ListItemText primary={primary} secondary={secondary} />
                  </ListItemButton>
                </ListItem>
              ) : (
                <ListItem key={article.id} divider>
                  <ListItemText primary={primary} secondary={secondary} />
                </ListItem>
              );
            })}
        </List>
      </Paper>

      {!isError && (
        <TablePagination
          component="div"
          count={total}
          page={page}
          onPageChange={(e, next) => setPage(next)}
          rowsPerPage={PAGE_LIMIT}
          rowsPerPageOptions={[PAGE_LIMIT]}
          labelDisplayedRows={({ from, to, count }) =>
            `${from}–${to} از ${count}`
          }
        />
      )}
    </Box>
  );
}
