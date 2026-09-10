import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  LinearProgress,
  MenuItem,
  Skeleton,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";

import { useAuth } from "../../context/AuthContext";
import {
  useAddOrgMember,
  useAdminRoster,
  useCreateSupportCategory,
  useOrgMembers,
  useSetOrgMemberStatus,
  useSupportAdminCategories,
  useSupportTeamWorkload,
  useUpdateSupportCategory,
} from "../../api/hooks";

/**
 * OPS-054 — Admin support management (categories + team roster + workload).
 *
 * Everything here is REAL and reuses the canonical sources:
 *  - categories CRUD on the SAME `support_categories` table the tickets use
 *    (no parallel storage); slug is immutable; there is NO hard delete —
 *    `enabled` is the lifecycle (a disabled category disappears from NEW
 *    filter choices and new tickets, existing tickets keep their history);
 *    audits `support.category.*` happen server-side;
 *  - the roster is the CANONICAL `organization_member` surface (OPS-012) —
 *    no support_agents table exists or is invented; suspension is the
 *    OPS-012 lifecycle (server-side immediate access cutoff, audited
 *    `org.member.*`), never a frontend toggle;
 *  - workload comes from the REAL server aggregate (`GET /admin/support/
 *    teams/{org_id}/workload`, GROUP BY over chat_conversations) — never
 *    client-side counting of whatever happens to be loaded;
 *  - every management view is 403-aware: a non-privileged admin workspace
 *    user sees «مجاز نیستید», never an empty table (the backend remains
 *    the authority — the frontend gate only routes).
 */

const faRole = {
  agent: "کارشناس",
  supervisor: "سرپرست",
  admin: "مدیر",
  owner: "مالک",
  pharmacist: "داروساز",
  staff: "کارمند",
};

const faMemberStatus = {
  active: "فعال",
  suspended: "معلق",
};

function Forbidden() {
  return (
    <Alert severity="warning" role="alert" sx={{ mt: 2 }}>
      مجاز نیستید — این بخش نیازمند مجوز مدیریت پشتیبانی است.
    </Alert>
  );
}

/* ─────────── Categories ─────────── */

function CategoriesTab() {
  const { data, isPending, isError, error, refetch } = useSupportAdminCategories();
  const create = useCreateSupportCategory();
  const update = useUpdateSupportCategory();

  const [slug, setSlug] = useState("");
  const [nameFa, setNameFa] = useState("");
  const [formError, setFormError] = useState(null);
  const [confirmDisable, setConfirmDisable] = useState(null);

  const rows = data?.items ?? [];
  const forbidden = isError && error?.status === 403;

  const onCreate = (event) => {
    event.preventDefault();
    setFormError(null);
    const trimmedSlug = slug.trim();
    const trimmedName = nameFa.trim();
    if (!/^[a-z0-9-]+$/.test(trimmedSlug)) {
      setFormError("شناسه فقط حروف کوچک لاتین، رقم و خط تیره است.");
      return;
    }
    if (!trimmedName) {
      setFormError("نام دسته الزامی است.");
      return;
    }
    create.mutate(
      { slug: trimmedSlug, name_fa: trimmedName },
      {
        onSuccess: () => {
          setSlug("");
          setNameFa("");
        },
        onError: (e) =>
          setFormError(
            e?.code === "SUPPORT_CATEGORY_DUPLICATE"
              ? "دسته‌ای با این شناسه قبلاً ثبت شده است."
              : "ایجاد دسته ناموفق بود.",
          ),
      },
    );
  };

  if (isPending) {
    return (
      <Stack spacing={1} sx={{ mt: 2 }}>
        <LinearProgress aria-label="در حال بارگذاری" />
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} variant="rectangular" height={44} />
        ))}
      </Stack>
    );
  }

  if (forbidden) return <Forbidden />;

  if (isError) {
    return (
      <Alert
        severity="error"
        role="alert"
        sx={{ mt: 2 }}
        action={
          <Button color="inherit" size="small" onClick={() => refetch()}>
            تلاش مجدد
          </Button>
        }
      >
        دریافت دسته‌بندی‌ها ناموفق بود.
      </Alert>
    );
  }

  return (
    <Box sx={{ mt: 2 }}>
      <Box
        component="form"
        onSubmit={onCreate}
        aria-label="ایجاد دسته"
        sx={{ display: "flex", gap: 2, flexWrap: "wrap", alignItems: "center", mb: 2 }}
      >
        <TextField
          size="small"
          label="شناسه (slug)"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          inputProps={{ maxLength: 80 }}
          sx={{ minWidth: 200 }}
        />
        <TextField
          size="small"
          label="نام دسته"
          value={nameFa}
          onChange={(e) => setNameFa(e.target.value)}
          inputProps={{ maxLength: 200 }}
          sx={{ minWidth: 220 }}
        />
        <Button type="submit" variant="contained" disabled={create.isPending}>
          افزودن دسته
        </Button>
      </Box>
      {formError && (
        <Alert severity="error" role="alert" sx={{ mb: 2 }}>
          {formError}
        </Alert>
      )}

      <TableContainer>
        <Table size="small" aria-label="دسته‌بندی‌های پشتیبانی">
          <TableHead>
            <TableRow>
              <TableCell>نام</TableCell>
              <TableCell>شناسه</TableCell>
              <TableCell>وضعیت</TableCell>
              <TableCell>اقدام</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} align="center">
                  <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                    دسته‌ای ثبت نشده است.
                  </Typography>
                </TableCell>
              </TableRow>
            )}
            {rows.map((c) => (
              <TableRow key={c.id}>
                <TableCell>{c.name_fa}</TableCell>
                <TableCell dir="ltr" sx={{ textAlign: "right" }}>
                  {c.slug}
                </TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={c.enabled ? "فعال" : "غیرفعال"}
                    color={c.enabled ? "success" : "default"}
                  />
                </TableCell>
                <TableCell>
                  {c.enabled ? (
                    <Button
                      size="small"
                      color="warning"
                      onClick={() => setConfirmDisable(c)}
                    >
                      غیرفعال‌سازی
                    </Button>
                  ) : (
                    <Button
                      size="small"
                      onClick={() =>
                        update.mutate(
                          { categoryId: c.id, enabled: true },
                          {
                            onError: () =>
                              setFormError("تغییر وضعیت دسته ناموفق بود."),
                          },
                        )
                      }
                    >
                      فعال‌سازی
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Disabling is a lifecycle decision with user impact — confirmed. */}
      <Dialog
        open={Boolean(confirmDisable)}
        onClose={() => setConfirmDisable(null)}
        aria-labelledby="disable-cat-title"
      >
        <DialogTitle id="disable-cat-title">غیرفعال‌سازی دسته</DialogTitle>
        <DialogContent>
          <DialogContentText>
            دسته «{confirmDisable?.name_fa}» از گزینه‌های جدید حذف می‌شود؛
            تیکت‌های موجود دستهٔ خود را حفظ می‌کنند. ادامه می‌دهید؟
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDisable(null)}>انصراف</Button>
          <Button
            variant="contained"
            color="warning"
            onClick={() => {
              update.mutate(
                { categoryId: confirmDisable.id, enabled: false },
                {
                  onError: () =>
                    setFormError("تغییر وضعیت دسته ناموفق بود."),
                },
              );
              setConfirmDisable(null);
            }}
          >
            غیرفعال‌سازی
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

/* ─────────── Team roster + workload ─────────── */

function TeamTab({ orgId }) {
  const { user } = useAuth();
  const roster = useOrgMembers(orgId);
  const workload = useSupportTeamWorkload(orgId);
  const setStatus = useSetOrgMemberStatus(orgId);
  const addMember = useAddOrgMember(orgId);

  const [confirmStatus, setConfirmStatus] = useState(null); // {member, next}
  const [newUserId, setNewUserId] = useState("");
  const [newRole, setNewRole] = useState("agent");
  const [teamError, setTeamError] = useState(null);

  const members = roster.data?.members ?? [];
  const openByUser = new Map(
    (workload.data?.items ?? []).map((w) => [w.assignee_id, w.open_count]),
  );

  if (!orgId) {
    return (
      <Alert severity="info" sx={{ mt: 2 }}>
        برای مشاهدهٔ تیم، یک تیم پشتیبانی انتخاب کنید.
      </Alert>
    );
  }

  if (roster.isPending) {
    return (
      <Stack spacing={1} sx={{ mt: 2 }}>
        <LinearProgress aria-label="در حال بارگذاری" />
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} variant="rectangular" height={44} />
        ))}
      </Stack>
    );
  }

  if (roster.isError && roster.error?.status === 403) return <Forbidden />;

  if (roster.isError) {
    return (
      <Alert
        severity="error"
        role="alert"
        sx={{ mt: 2 }}
        action={
          <Button color="inherit" size="small" onClick={() => roster.refetch()}>
            تلاش مجدد
          </Button>
        }
      >
        دریافت فهرست تیم ناموفق بود.
      </Alert>
    );
  }

  return (
    <Box sx={{ mt: 2 }}>
      <Box
        component="form"
        aria-label="افزودن عضو"
        onSubmit={(e) => {
          e.preventDefault();
          setTeamError(null);
          addMember.mutate(
            { user_id: newUserId.trim(), role_in_org: newRole },
            {
              onSuccess: () => setNewUserId(""),
              onError: (e) =>
                setTeamError(
                  e?.status === 409
                    ? "این کاربر عضو تیم است."
                    : "افزودن عضو ناموفق بود.",
                ),
            },
          );
        }}
        sx={{ display: "flex", gap: 2, flexWrap: "wrap", alignItems: "center", mb: 2 }}
      >
        <TextField
          size="small"
          label="شناسهٔ کاربر (uuid)"
          value={newUserId}
          onChange={(e) => setNewUserId(e.target.value)}
          sx={{ minWidth: 280 }}
        />
        <TextField
          select
          size="small"
          label="نقش در تیم"
          value={newRole}
          onChange={(e) => setNewRole(e.target.value)}
          sx={{ minWidth: 150 }}
        >
          <MenuItem value="agent">{faRole.agent}</MenuItem>
          <MenuItem value="supervisor">{faRole.supervisor}</MenuItem>
          <MenuItem value="admin">{faRole.admin}</MenuItem>
        </TextField>
        <Button type="submit" variant="contained" disabled={addMember.isPending}>
          افزودن عضو
        </Button>
      </Box>
      {teamError && (
        <Alert severity="error" role="alert" sx={{ mb: 2 }}>
          {teamError}
        </Alert>
      )}

      <TableContainer>
        {workload.isFetching && !workload.isPending && (
          <LinearProgress aria-label="در حال بارگذاری" />
        )}
        <Table size="small" aria-label="تیم پشتیبانی">
          <TableHead>
            <TableRow>
              <TableCell>کاربر</TableCell>
              <TableCell>نقش</TableCell>
              <TableCell>وضعیت</TableCell>
              <TableCell>عضویت از</TableCell>
              <TableCell>تیکت‌های باز</TableCell>
              <TableCell>اقدام</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {members.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center">
                  <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                    عضوی ثبت نشده است.
                  </Typography>
                </TableCell>
              </TableRow>
            )}
            {members.map((m) => {
              const ended = Boolean(m.ended_at);
              return (
                <TableRow key={m.member_id}>
                  <TableCell>
                    {m.user_id === user?.user_id ? (
                      "شما"
                    ) : (
                      <span dir="ltr">{m.user_id}</span>
                    )}
                  </TableCell>
                  <TableCell>{faRole[m.role_in_org] ?? m.role_in_org}</TableCell>
                  <TableCell>
                    {ended ? (
                      <Chip size="small" label="حذف‌شده" />
                    ) : (
                      <Chip
                        size="small"
                        label={faMemberStatus[m.status] ?? m.status}
                        color={m.status === "active" ? "success" : "warning"}
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    {m.joined_at
                      ? new Date(m.joined_at).toLocaleDateString("fa-IR")
                      : "—"}
                  </TableCell>
                  <TableCell>
                    {/* REAL server count; «—» for non-assigned/ended rows —
                        never a fabricated zero */}
                    {openByUser.has(m.user_id)
                      ? openByUser.get(m.user_id)
                      : "—"}
                  </TableCell>
                  <TableCell>
                    {!ended && m.status === "active" && (
                      <Button
                        size="small"
                        color="warning"
                        onClick={() =>
                          setConfirmStatus({ member: m, next: "suspended" })
                        }
                      >
                        تعلیق دسترسی
                      </Button>
                    )}
                    {!ended && m.status === "suspended" && (
                      <Button
                        size="small"
                        onClick={() =>
                          setConfirmStatus({ member: m, next: "active" })
                        }
                      >
                        فعال‌سازی
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
      {workload.isError && !roster.isError && (
        <Alert severity="error" role="alert" sx={{ mt: 1 }}>
          دریافت بار کاری ناموفق بود.
        </Alert>
      )}

      {/* Suspension = OPS-012 access cutoff — destructive, confirmed. */}
      <Dialog
        open={Boolean(confirmStatus)}
        onClose={() => setConfirmStatus(null)}
        aria-labelledby="member-status-title"
      >
        <DialogTitle id="member-status-title">
          {confirmStatus?.next === "suspended" ? "تعلیق عضو" : "فعال‌سازی عضو"}
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            {confirmStatus?.next === "suspended"
              ? "با تعلیق، دسترسی این عضو بلافاصله و از سمت سرور قطع می‌شود. ادامه می‌دهید؟"
              : "دسترسی این عضو بازگردانده می‌شود. ادامه می‌دهید؟"}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmStatus(null)}>انصراف</Button>
          <Button
            variant="contained"
            color={confirmStatus?.next === "suspended" ? "warning" : "primary"}
            onClick={() => {
              setStatus.mutate(
                { memberId: confirmStatus.member.member_id, status: confirmStatus.next },
                {
                  onError: () => setTeamError("تغییر وضعیت عضو ناموفق بود."),
                },
              );
              setConfirmStatus(null);
            }}
          >
            تأیید
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

/* ─────────── Page ─────────── */

export default function SupportAdminPage() {
  // REAL organization list, filtered to support_team by the SERVER
  // (orgs.read) — the panel never guesses an org id.
  const orgs = useAdminRoster("organizations", { kind: "support_team" });
  const [tab, setTab] = useState("categories");
  const [orgId, setOrgId] = useState("");

  const orgRows = orgs.data?.organizations ?? [];

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        مدیریت پشتیبانی
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        دسته‌بندی‌ها روی همان جدول تیکت‌ها؛ تیم از ساختار عضویت سازمانی؛ بار
        کاری از شمارش واقعی سرور.
      </Typography>

      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
        <TextField
          select
          size="small"
          label="تیم پشتیبانی"
          value={orgId}
          onChange={(e) => setOrgId(e.target.value)}
          sx={{ minWidth: 260 }}
        >
          {orgs.data && orgRows.length === 0 && (
            <MenuItem disabled value="">
              تیمی ثبت نشده است
            </MenuItem>
          )}
          {orgRows.map((o) => (
            <MenuItem key={o.org_id} value={o.org_id}>
              {o.name}
            </MenuItem>
          ))}
        </TextField>
        {orgs.isFetching && orgs.isPending && (
          <LinearProgress sx={{ width: 120 }} aria-label="در حال بارگذاری" />
        )}
      </Stack>
      {orgs.isError && (
        <Alert
          severity="error"
          role="alert"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={() => orgs.refetch()}>
              تلاش مجدد
            </Button>
          }
        >
          دریافت فهرست تیم‌های پشتیبانی ناموفق بود.
        </Alert>
      )}

      <Tabs value={tab} onChange={(e, v) => setTab(v)} sx={{ mb: 1 }}>
        <Tab value="categories" label="دسته‌بندی‌ها" />
        <Tab value="team" label="تیم و بار کاری" />
      </Tabs>

      {tab === "categories" && <CategoriesTab />}
      {tab === "team" && <TeamTab orgId={orgId} />}
    </Box>
  );
}
