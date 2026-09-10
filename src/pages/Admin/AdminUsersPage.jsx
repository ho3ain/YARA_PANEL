import { Link as RouterLink } from "react-router-dom";
import { Link as MuiLink } from "@mui/material";

import { useMemo, useState } from "react";

import { useAdminUsers } from "../../api/hooks";
import {
  Alert,
  Box,
  Button,
  Chip,
  LinearProgress,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";


/**
 * OPS-031 — Admin Users workspace. Server-side pagination/search/filters via
 * GET /admin/users. The email/phone values are exactly what the server sent:
 * masked unless the session holds users.pii.read — the panel never unmasks
 * and never pretends a masked value is complete. Rows deliberately do NOT
 * navigate anywhere yet: the user-detail route is the NEXT OPS step, and a
 * dead link would be a lie.
 */
const ROLES = ["admin", "support", "pharmacist", "doctor", "patient", "caregiver"];
const STATUSES = ["active", "suspended"];

const faRole = {
  admin: "مدیر",
  support: "پشتیبان",
  pharmacist: "داروساز",
  doctor: "پزشک",
  patient: "بیمار",
  caregiver: "مراقب",
};

export default function AdminUsersPage() {
  const [page, setPage] = useState(0); // MUI 0-based; the API is 1-based
  const [limit, setLimit] = useState(10);
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");

  const params = useMemo(
    () => ({
      page: page + 1,
      limit,
      q: q || undefined,
      role: role || undefined,
      status: status || undefined,
    }),
    [page, limit, q, role, status],
  );

  const { data, isPending, isError, refetch, isFetching } = useAdminUsers(params);
  const users = Array.isArray(data?.users) ? data.users : [];

  const resetPaging = (apply) => {
    setPage(0);
    apply();
  };

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        کاربران
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        جست‌وجو و فهرست حساب‌ها؛ اطلاعات تماس را سرور بر اساس مجوز پوشانده است.
      </Typography>

      <Box
        component="form"
        onSubmit={(e) => {
          e.preventDefault();
          resetPaging(() => setQ(qInput.trim()));
        }}
        sx={{
          display: "flex",
          flexWrap: "wrap",
          gap: 2,
          alignItems: "center",
          mb: 2,
        }}
      >
        <TextField
          size="small"
          label="جست‌وجو (ایمیل یا شماره)"
          value={qInput}
          onChange={(e) => setQInput(e.target.value)}
          sx={{ minWidth: 240 }}
        />
        <TextField
          select
          size="small"
          label="نقش"
          value={role}
          onChange={(e) => resetPaging(() => setRole(e.target.value))}
          sx={{ minWidth: 140 }}
        >
          <MenuItem value="">همه</MenuItem>
          {ROLES.map((r) => (
            <MenuItem key={r} value={r}>
              {faRole[r]}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="وضعیت"
          value={status}
          onChange={(e) => resetPaging(() => setStatus(e.target.value))}
          sx={{ minWidth: 140 }}
        >
          <MenuItem value="">همه</MenuItem>
          {STATUSES.map((s) => (
            <MenuItem key={s} value={s}>
              {s === "active" ? "فعال" : "معلق"}
            </MenuItem>
          ))}
        </TextField>
        <Button type="submit" variant="contained">
          جست‌وجو
        </Button>
      </Box>

      {isError && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={() => refetch()}>
              تلاش مجدد
            </Button>
          }
        >
          دریافت فهرست کاربران ناموفق بود؛ لطفاً دوباره تلاش کنید.
        </Alert>
      )}

      <TableContainer>
        {isFetching && <LinearProgress aria-label="در حال بارگذاری" />}
        <Table size="small" aria-label="فهرست کاربران">
          <TableHead>
            <TableRow>
              <TableCell>ایمیل</TableCell>
              <TableCell>شماره تماس</TableCell>
              <TableCell>نقش</TableCell>
              <TableCell>وضعیت</TableCell>
              <TableCell>تاریخ ایجاد</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isPending &&
              [0, 1, 2].map((i) => (
                <TableRow key={`skeleton-${i}`}>
                  <TableCell colSpan={5}>…</TableCell>
                </TableRow>
              ))}

            {!isPending && !isError && users.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                    کاربری با این معیارها یافت نشد.
                  </Typography>
                </TableCell>
              </TableRow>
            )}

            {!isPending &&
              users.map((u) => (
                <TableRow key={u.user_id} hover>
                  <TableCell>
                    <MuiLink
                      component={RouterLink}
                      to={`/admin/users/${u.user_id}`}
                      underline="hover"
                    >
                      {u.email ?? "—"}
                    </MuiLink>
                  </TableCell>
                  <TableCell dir="ltr" sx={{ textAlign: "right" }}>
                    {u.phone_number ?? "—"}
                  </TableCell>
                  <TableCell>{faRole[u.role] ?? u.role}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={u.status === "active" ? "فعال" : "معلق"}
                      color={u.status === "active" ? "success" : "warning"}
                    />
                  </TableCell>
                  <TableCell>{new Date(u.created_at).toLocaleDateString("fa-IR")}</TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        component="div"
        count={data?.total ?? 0}
        page={page}
        onPageChange={(e, p) => setPage(p)}
        rowsPerPage={limit}
        onRowsPerPageChange={(e) => {
          setLimit(parseInt(e.target.value, 10));
          setPage(0);
        }}
        rowsPerPageOptions={[10, 20, 50]}
        labelRowsPerPage="تعداد در صفحه"
      />
    </Box>
  );
}
