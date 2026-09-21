import { Link as RouterLink } from "react-router-dom";
import { Link as MuiLink } from "@mui/material";

import { useMemo, useState } from "react";

import {
  useAdminUsers,
  useCreateStaffUser,
  useSetUserStatus,
  useUpdateUserRole,
} from "../../api/hooks";
import { useAuth } from "../../context/AuthContext";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  LinearProgress,
  MenuItem,
  Stack,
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
const ROLES = [
  "super_admin",
  "admin",
  "support",
  "pharmacist",
  "doctor",
  "patient",
  "caregiver",
];
const STATUSES = ["active", "suspended"];

/**
 * SUPER-ADMIN FOUNDATION §9 — roles the backend ACTUALLY allows through
 * POST /admin/users (STAFF_ASSIGNABLE_ROLES). `super_admin` is deliberately
 * absent: it is provisioned only by the audited seed bootstrap, and the UI
 * never offers a field the backend does not support.
 */
const CREATABLE_ROLES = ["admin", "support", "pharmacist", "doctor"];

const faRole = {
  super_admin: "مدیر ارشد",
  admin: "مدیر",
  support: "پشتیبان",
  pharmacist: "داروساز",
  doctor: "پزشک",
  patient: "بیمار",
  caregiver: "مراقب",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const E164_RE = /^\+[1-9]\d{1,14}$/;
const PASSWORD_RULES = [
  { re: /.{8,}/, text: "حداقل ۸ نویسه" },
  { re: /[A-Z]/, text: "حرف بزرگ" },
  { re: /[a-z]/, text: "حرف کوچک" },
  { re: /[0-9]/, text: "رقم" },
  { re: /[\W_]/, text: "نویسهٔ خاص" },
];

/** Known backend validation codes → honest Persian text (never the raw string). */
const VALIDATION_MESSAGES = {
  "AUTH.PHONE_REQUIRED": "شمارهٔ تماس الزامی است.",
  "AUTH.PHONE_E164_FORMAT":
    "شمارهٔ تماس باید با + و در قالب E.164 باشد (مثلاً +989123456789).",
  "AUTH.PASSWORD_REQUIRED": "رمز عبور الزامی است.",
  "AUTH.PASSWORD_MIN_LENGTH": "رمز عبور باید حداقل ۸ نویسه باشد.",
  "AUTH.PASSWORD_UPPERCASE_REQUIRED": "رمز عبور باید حداقل یک حرف بزرگ داشته باشد.",
  "AUTH.PASSWORD_LOWERCASE_REQUIRED": "رمز عبور باید حداقل یک حرف کوچک داشته باشد.",
  "AUTH.PASSWORD_DIGIT_REQUIRED": "رمز عبور باید حداقل یک رقم داشته باشد.",
  "AUTH.PASSWORD_SPECIAL_REQUIRED": "رمز عبور باید حداقل یک نویسهٔ خاص داشته باشد.",
  "AUTH.ROLE_NOT_ALLOWED": "نقش انتخابی برای ساخت حساب مجاز نیست.",
};

const STATUS_MESSAGES = {
  400: "اطلاعات ارسالی معتبر نیست؛ لطفاً فیلدها را بررسی کنید.",
  401: "نشست شما معتبر نیست؛ لطفاً دوباره وارد شوید.",
  403: "اجازهٔ انجام این عملیات را ندارید (تصمیم با سرور است).",
  404: "کاربر مورد نظر یافت نشد یا برای شما قابل مشاهده نیست.",
  409: "این عملیات با وضعیت فعلی تضاد دارد.",
  422: "اعتبارسنجی ناموفق بود.",
  500: "خطای سرور؛ لطفاً دوباره تلاش کنید.",
};

function rawMessages(error) {
  const raw = error?.response?.data?.message ?? error?.message;
  if (Array.isArray(raw)) return raw.map(String);
  return raw ? [String(raw)] : [];
}

/** §15 — every failure maps to an honest Persian message; success is never faked. */
function describeUserAdminError(error, fallback) {
  const status = error?.status ?? error?.response?.status ?? null;
  const raws = rawMessages(error);

  if (status === 400) {
    const mapped = raws
      .map((code) => VALIDATION_MESSAGES[code])
      .filter(Boolean);
    if (mapped.length) return mapped.join(" ");
  }
  if (status === 403) {
    if (raws.some((m) => /own role|own account status/i.test(m)))
      return "تغییر نقش یا وضعیت حساب خودتان مجاز نیست.";
    if (raws.some((m) => /super admin/i.test(m)))
      return "فقط یک مدیر ارشد می‌تواند نقش یا وضعیت حساب مدیر ارشد را تغییر دهد.";
  }
  if (status === 409) {
    if (raws.some((m) => /already in use/i.test(m)))
      return "این ایمیل یا شمارهٔ تماس قبلاً ثبت شده است.";
    if (raws.some((m) => /last active super admin/i.test(m)))
      return "نمی‌توان آخرین مدیر ارشد فعال را تنزل داد یا معلق کرد.";
    if (raws.some((m) => /last active admin/i.test(m)))
      return "نمی‌توان آخرین مدیر فعال را تنزل داد یا معلق کرد.";
  }
  return STATUS_MESSAGES[status] ?? fallback;
}

const EMPTY_FORM = {
  email: "",
  phone_number: "",
  password: "",
  role: "support",
};

export default function AdminUsersPage() {
  const [page, setPage] = useState(0); // MUI 0-based; the API is 1-based
  const [limit, setLimit] = useState(10);
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");

  // SUPER-ADMIN FOUNDATION §9-§11 — User & Access Management. The signed-in
  // identity is used ONLY to explain the server's lockout rules in the UI
  // (self, super-admin target); it never grants anything.
  const { user } = useAuth();
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [roleTarget, setRoleTarget] = useState(null);
  const [roleDraft, setRoleDraft] = useState("");

  const createUser = useCreateStaffUser();
  const changeRole = useUpdateUserRole();
  const changeStatus = useSetUserStatus();
  const busy = createUser.isPending || changeRole.isPending || changeStatus.isPending;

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

  const formValid =
    EMAIL_RE.test(form.email.trim()) &&
    E164_RE.test(form.phone_number.trim()) &&
    PASSWORD_RULES.every((rule) => rule.re.test(form.password)) &&
    CREATABLE_ROLES.includes(form.role);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setFormError(null);
    setCreateOpen(true);
  };

  const submitCreate = async (event) => {
    event.preventDefault();
    if (!formValid || createUser.isPending) return; // no doomed or duplicate submits
    setFormError(null);
    try {
      await createUser.mutateAsync({
        email: form.email.trim(),
        phone_number: form.phone_number.trim(),
        password: form.password,
        role: form.role,
      });
      setCreateOpen(false);
      setForm(EMPTY_FORM);
      setNotice(
        "حساب ساخته شد و ایمیل دعوت از سمت سرور ارسال/ثبت شد. ورود نخست نیازمند تغییر رمز عبور است.",
      );
    } catch (error) {
      setFormError(describeUserAdminError(error, "ساخت حساب ناموفق بود."));
    }
  };

  const submitRole = async () => {
    if (!roleTarget || !CREATABLE_ROLES.includes(roleDraft) || changeRole.isPending) return;
    if (roleDraft === roleTarget.role) {
      setRoleTarget(null);
      return;
    }
    setFormError(null);
    try {
      await changeRole.mutateAsync({ userId: roleTarget.user_id, role: roleDraft });
      setNotice(`نقش ${roleTarget.email ?? "کاربر"} به «${faRole[roleDraft] ?? roleDraft}» تغییر کرد.`);
      setRoleTarget(null);
    } catch (error) {
      setNotice(null);
      setFormError(describeUserAdminError(error, "تغییر نقش ناموفق بود."));
    }
  };

  const submitStatus = async (target, nextStatus) => {
    if (changeStatus.isPending) return;
    setFormError(null);
    try {
      await changeStatus.mutateAsync({ userId: target.user_id, status: nextStatus });
      setNotice(
        nextStatus === "suspended"
          ? `حساب ${target.email ?? "کاربر"} معلق شد؛ دسترسی او سمت سرور قطع شده است.`
          : `حساب ${target.email ?? "کاربر"} دوباره فعال شد.`,
      );
    } catch (error) {
      setNotice(null);
      setFormError(describeUserAdminError(error, "تغییر وضعیت ناموفق بود."));
    }
  };

  /** The server owns these rules; the UI only explains them instead of offering a doomed click. */
  const lockReason = (target) => {
    if (target.user_id === user?.user_id)
      return "تغییر نقش یا وضعیت حساب خودتان مجاز نیست.";
    if (target.role === "super_admin" && user?.role !== "super_admin")
      return "فقط یک مدیر ارشد می‌تواند حساب مدیر ارشد را تغییر دهد.";
    return null;
  };

  return (
    <Box>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="flex-start"
        spacing={2}
        sx={{ mb: 1 }}
      >
        <Box>
          <Typography variant="h5" fontWeight={700} gutterBottom>
            کاربران
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            جست‌وجو و فهرست حساب‌ها؛ اطلاعات تماس را سرور بر اساس مجوز پوشانده
            است. ساخت حساب، تغییر نقش و تعلیق/فعال‌سازی واقعی و audit‌شده از
            همان مسیر رسمی backend انجام می‌شود.
          </Typography>
        </Box>
        <Button variant="contained" onClick={openCreate} sx={{ mt: 0.5 }}>
          ایجاد کاربر
        </Button>
      </Stack>

      {notice && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}
      {formError && !createOpen && !roleTarget && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setFormError(null)}>
          {formError}
        </Alert>
      )}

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
              <TableCell>عملیات</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isPending &&
              [0, 1, 2].map((i) => (
                <TableRow key={`skeleton-${i}`}>
                  <TableCell colSpan={6}>…</TableCell>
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
                  <TableCell>
                    {(() => {
                      const locked = lockReason(u);
                      return (
                        <Stack direction="row" spacing={0.5} flexWrap="wrap">
                          <Button
                            size="small"
                            variant="outlined"
                            disabled={busy || Boolean(locked)}
                            title={locked ?? undefined}
                            onClick={() => {
                              setFormError(null);
                              setRoleTarget(u);
                              setRoleDraft(u.role);
                            }}
                          >
                            تغییر نقش
                          </Button>
                          <Button
                            size="small"
                            color={u.status === "active" ? "warning" : "success"}
                            variant="outlined"
                            disabled={busy || Boolean(locked)}
                            title={locked ?? undefined}
                            onClick={() =>
                              submitStatus(
                                u,
                                u.status === "active" ? "suspended" : "active",
                              )
                            }
                          >
                            {u.status === "active" ? "تعلیق" : "فعال‌سازی"}
                          </Button>
                        </Stack>
                      );
                    })()}
                  </TableCell>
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

      {/* §9 — create staff user: only fields the backend ACTUALLY supports
          (email, phone_number, password, role). No first/last name field:
          auth.users has no such columns and a fake field would be a lie. */}
      <Dialog open={createOpen} onClose={() => !createUser.isPending && setCreateOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>ایجاد حساب کارکنان</DialogTitle>
        <Box component="form" onSubmit={submitCreate} noValidate>
          <DialogContent sx={{ display: "grid", gap: 2, pt: 1 }}>
            <TextField
              label="ایمیل"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              inputProps={{ "aria-label": "ایمیل کاربر جدید" }}
              disabled={createUser.isPending}
            />
            <TextField
              label="شمارهٔ تماس (E.164)"
              required
              dir="ltr"
              placeholder="+989123456789"
              value={form.phone_number}
              onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
              inputProps={{ "aria-label": "شماره تماس کاربر جدید" }}
              disabled={createUser.isPending}
            />
            <TextField
              label="رمز عبور اولیه"
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              inputProps={{ "aria-label": "رمز عبور کاربر جدید" }}
              helperText={
                PASSWORD_RULES.filter((r) => !r.re.test(form.password)).length
                  ? `نیازمند: ${PASSWORD_RULES.filter((r) => !r.re.test(form.password))
                      .map((r) => r.text)
                      .join("، ")}`
                  : "قواعد رمز عبور رعایت شده است."
              }
              disabled={createUser.isPending}
            />
            <TextField
              select
              label="نقش"
              required
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              inputProps={{ "aria-label": "نقش کاربر جدید" }}
              helperText="نقش «مدیر ارشد» از این فرم قابل تخصیص نیست (فقط seed رسمی و audit‌شده)."
              disabled={createUser.isPending}
            >
              {CREATABLE_ROLES.map((r) => (
                <MenuItem key={r} value={r}>
                  {faRole[r]}
                </MenuItem>
              ))}
            </TextField>
            <Typography variant="caption" color="text.secondary">
              حساب با «ورود نخست نیازمند تغییر رمز» ساخته می‌شود و ایمیل دعوت
              از طریق transport واقعی سرور ارسال (یا صادقانه به‌عنوان ناموفق
              ثبت) می‌شود.
            </Typography>
            {formError && <Alert severity="error">{formError}</Alert>}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setCreateOpen(false)} disabled={createUser.isPending}>
              انصراف
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={!formValid || createUser.isPending}
            >
              {createUser.isPending ? "در حال ساخت…" : "ساخت حساب"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* §10 — role change (server rules: self-lockout, last-admin, super-admin policy) */}
      <Dialog open={Boolean(roleTarget)} onClose={() => !changeRole.isPending && setRoleTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>
          تغییر نقش {roleTarget?.email ?? ""}
        </DialogTitle>
        <DialogContent sx={{ display: "grid", gap: 2, pt: 1 }}>
          <TextField
            select
            label="نقش جدید"
            value={roleDraft}
            onChange={(e) => setRoleDraft(e.target.value)}
            inputProps={{ "aria-label": "نقش جدید" }}
            disabled={changeRole.isPending}
          >
            {CREATABLE_ROLES.map((r) => (
              <MenuItem key={r} value={r}>
                {faRole[r]}
              </MenuItem>
            ))}
          </TextField>
          {roleTarget?.role === "super_admin" && (
            <Alert severity="warning">
              این حساب «مدیر ارشد» است؛ تنزل آن فقط با سیاست صریح سرور انجام
              می‌شود و آخرین مدیر ارشد فعال قابل تنزل نیست. این عملیات با actor
              واقعی audit می‌شود.
            </Alert>
          )}
          {formError && <Alert severity="error">{formError}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRoleTarget(null)} disabled={changeRole.isPending}>
            انصراف
          </Button>
          <Button
            variant="contained"
            onClick={submitRole}
            disabled={
              changeRole.isPending ||
              !CREATABLE_ROLES.includes(roleDraft) ||
              roleDraft === roleTarget?.role
            }
          >
            {changeRole.isPending ? "در حال ثبت…" : "ثبت تغییر نقش"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
