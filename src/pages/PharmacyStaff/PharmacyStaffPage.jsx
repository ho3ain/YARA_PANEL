import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

import {
  usePharmacyStaffRoster,
  useStaffInviteMutation,
  useStaffRevokeInviteMutation,
  useStaffAcceptInviteMutation,
  useStaffStatusMutation,
  useStaffRemoveMutation,
} from "../../api/hooks";

const ROLE_LABELS = {
  owner: "مالک",
  pharmacist: "داروساز",
  staff: "کارمند",
};

const STATUS_LABELS = {
  active: "فعال",
  suspended: "معلق",
};

/**
 * OPS-062 — «کارکنان داروخانه». The roster IS the canonical organization
 * membership (server truth, OPS-012) — the page never invents a member
 * store. Every destructive action (suspend / remove / revoke invite) runs
 * through an explicit confirmation dialog; the invite dialog requires email
 * + role (locked vocabulary: pharmacist | staff — owner is transfer-only);
 * the accept form takes the single-use token (the org comes from the
 * invite server-side). Errors surface honestly — including 409 conflicts
 * like "already a member" or "invite consumed".
 */
export default function PharmacyStaffPage() {
  const { data, isPending, isError, refetch } = usePharmacyStaffRoster();
  const invite = useStaffInviteMutation();
  const revoke = useStaffRevokeInviteMutation();
  const accept = useStaffAcceptInviteMutation();
  const setStatus = useStaffStatusMutation();
  const remove = useStaffRemoveMutation();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("staff");
  const [inviteToken, setInviteToken] = useState(null);

  const [acceptOpen, setAcceptOpen] = useState(false);
  const [acceptToken, setAcceptToken] = useState("");

  const [confirmStatus, setConfirmStatus] = useState(null); // {member, next}
  const [confirmRemove, setConfirmRemove] = useState(null); // member
  const [confirmRevoke, setConfirmRevoke] = useState(null); // invite

  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const members = data?.members?.members ?? [];
  const pendingInvites = data?.pending_invites ?? [];

  const describeError = (err) => {
    const code = err?.response?.data?.error_code ?? err?.response?.data?.message;
    switch (code) {
      case "STAFF_ALREADY_MEMBER":
        return "این کاربر از قبل عضو فعال این سازمان است.";
      case "STAFF_INVITE_ALREADY_PENDING":
        return "برای این ایمیل یک دعوت در انتظار وجود دارد.";
      case "STAFF_INVITE_ROLE_INVALID":
        return "نقش انتخاب‌شده مجاز نیست.";
      case "STAFF_INVITE_EMAIL_INVALID":
        return "ایمیل معتبر نیست.";
      case "STAFF_INVITE_NOT_PENDING":
        return "این دعوت دیگر در انتظار نیست (مصرف یا لغو شده است).";
      case "STAFF_INVITE_EXPIRED":
        return "مهلت این دعوت تمام شده است.";
      case "STAFF_INVITE_EMAIL_MISMATCH":
        return "این دعوت متعلق به ایمیل دیگری است.";
      default:
        return "انجام عملیات ناموفق بود؛ لطفاً دوباره تلاش کنید.";
    }
  };

  const handleInvite = () => {
    setError(null);
    invite.mutate(
      { email: inviteEmail.trim(), role_in_org: inviteRole },
      {
        onSuccess: (res) => {
          setInviteOpen(false);
          setInviteEmail("");
          setInviteRole("staff");
          setInviteToken(res?.token ?? null);
        },
        onError: (err) => setError(describeError(err)),
      },
    );
  };

  const handleAccept = () => {
    setError(null);
    accept.mutate(
      { token: acceptToken.trim() },
      {
        onSuccess: () => {
          setAcceptOpen(false);
          setAcceptToken("");
          setNotice("دعوت با موفقیت پذیرفته شد؛ عضویت شما فعال است.");
          refetch();
        },
        onError: (err) => setError(describeError(err)),
      },
    );
  };

  return (
    <Container>
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <h2>کارکنان داروخانه</h2>
        <Button
          variant="contained"
          onClick={() => {
            setInviteEmail("");
            setInviteRole("staff");
            setError(null);
            setInviteOpen(true);
          }}
        >
          دعوت همکار
        </Button>
      </Stack>

      {isPending && (
        <div style={{ display: "flex", justifyContent: "center", padding: 24 }}>
          <CircularProgress aria-label="در حال دریافت فهرست کارکنان" />
        </div>
      )}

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
          دریافت فهرست کارکنان ناموفق بود؛ لطفاً دوباره تلاش کنید.
        </Alert>
      )}

      {error && (
        <Alert severity="warning" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}
      {notice && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}

      {!isPending && !isError && (
        <TableContainer>
          <Table size="small" aria-label="اعضای سازمان داروخانه">
            <TableHead>
              <TableRow>
                <TableCell>کاربر</TableCell>
                <TableCell>نقش سازمانی</TableCell>
                <TableCell>وضعیت</TableCell>
                <TableCell>تاریخ عضویت</TableCell>
                <TableCell>عملیات</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {members.map((m) => (
                <TableRow key={m.member_id}>
                  <TableCell sx={{ direction: "ltr", textAlign: "left" }}>
                    {String(m.user_id).slice(0, 8)}…
                  </TableCell>
                  <TableCell>{ROLE_LABELS[m.role_in_org] ?? m.role_in_org}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      color={m.status === "active" ? "success" : "warning"}
                      label={STATUS_LABELS[m.status] ?? m.status}
                    />
                  </TableCell>
                  <TableCell>
                    {m.joined_at ? new Date(m.joined_at).toLocaleDateString("fa-IR") : "—"}
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1}>
                      {m.role_in_org !== "owner" && m.status === "active" && (
                        <Button
                          size="small"
                          color="warning"
                          onClick={() => {
                            setError(null);
                            setConfirmStatus({ member: m, next: "suspended" });
                          }}
                        >
                          تعلیق
                        </Button>
                      )}
                      {m.role_in_org !== "owner" && m.status === "suspended" && (
                        <Button
                          size="small"
                          color="success"
                          onClick={() => {
                            setError(null);
                            setConfirmStatus({ member: m, next: "active" });
                          }}
                        >
                          فعال‌سازی
                        </Button>
                      )}
                      {m.role_in_org !== "owner" && (
                        <Button
                          size="small"
                          color="error"
                          onClick={() => {
                            setError(null);
                            setConfirmRemove(m);
                          }}
                        >
                          حذف
                        </Button>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
              {members.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5}>
                    <Typography variant="body2" color="text.secondary">
                      عضوی در این سازمان ثبت نشده است.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {pendingInvites.length > 0 && (
        <Box sx={{ mt: 4 }}>
          <Typography variant="h6">دعوت‌های در انتظار</Typography>
          <TableContainer>
            <Table size="small" aria-label="دعوت‌های در انتظار">
              <TableHead>
                <TableRow>
                  <TableCell>ایمیل</TableCell>
                  <TableCell>نقش</TableCell>
                  <TableCell>انقضا</TableCell>
                  <TableCell>عملیات</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {pendingInvites.map((i) => (
                  <TableRow key={i.invite_id}>
                    <TableCell sx={{ direction: "ltr", textAlign: "left" }}>{i.email}</TableCell>
                    <TableCell>{ROLE_LABELS[i.role_in_org] ?? i.role_in_org}</TableCell>
                    <TableCell>
                      {new Date(i.expires_at).toLocaleDateString("fa-IR")}
                      {i.expired ? " (منقضی)" : ""}
                    </TableCell>
                    <TableCell>
                      {!i.expired && (
                        <Button
                          size="small"
                          color="error"
                          onClick={() => {
                            setError(null);
                            setConfirmRevoke(i);
                          }}
                        >
                          لغو دعوت
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      )}

      <Box sx={{ mt: 4 }}>
        <Button variant="outlined" onClick={() => { setAcceptToken(""); setError(null); setAcceptOpen(true); }}>
          پذیرش دعوت با توکن
        </Button>
      </Box>

      {/* invite dialog */}
      <Dialog
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        aria-labelledby="invite-staff-title"
      >
        <DialogTitle id="invite-staff-title">دعوت همکار جدید</DialogTitle>
        <DialogContent>
          <DialogContentText>
            توکن دعوت فقط یک‌بار نمایش داده می‌شود؛ فقط برای ایمیلِ همان همکار
            قابل استفاده است و پس از ۷۲ ساعت منقضی می‌شود.
          </DialogContentText>
          <TextField
            autoFocus
            required
            fullWidth
            margin="dense"
            type="email"
            label="ایمیل همکار"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            sx={{ direction: "ltr" }}
          />
          <TextField
            select
            required
            fullWidth
            margin="dense"
            label="نقش سازمانی"
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value)}
            SelectProps={{ native: true }}
            helperText="نقش «مالک» فقط از مسیر انتقال مالکیت قابل واگذاری است."
          >
            <option value="pharmacist">داروساز</option>
            <option value="staff">کارمند</option>
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setInviteOpen(false)}>انصراف</Button>
          <Button
            variant="contained"
            disabled={!inviteEmail.trim() || invite.isPending}
            onClick={handleInvite}
          >
            ارسال دعوت
          </Button>
        </DialogActions>
      </Dialog>

      {/* one-time token display */}
      <Dialog
        open={Boolean(inviteToken)}
        onClose={() => setInviteToken(null)}
        aria-labelledby="invite-token-title"
      >
        <DialogTitle id="invite-token-title">توکن دعوت (فقط همین یک‌بار)</DialogTitle>
        <DialogContent>
          <DialogContentText>
            این توکن را برای همکار ارسال کنید. پس از بستن این پنجره دوباره
            نمایش داده نمی‌شود.
          </DialogContentText>
          <Box
            sx={{
              mt: 1,
              p: 1,
              direction: "ltr",
              fontFamily: "monospace",
              bgcolor: "action.hover",
              borderRadius: 1,
            }}
          >
            {inviteToken}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button variant="contained" onClick={() => setInviteToken(null)}>
            متوجه شدم
          </Button>
        </DialogActions>
      </Dialog>

      {/* accept dialog */}
      <Dialog
        open={acceptOpen}
        onClose={() => setAcceptOpen(false)}
        aria-labelledby="accept-invite-title"
      >
        <DialogTitle id="accept-invite-title">پذیرش دعوت همکاری</DialogTitle>
        <DialogContent>
          <DialogContentText>
            توکن دریافتی را وارد کنید. پذیرش فقط با همان ایملی که دعوت برای آن
            صادر شده امکان‌پذیر است و عضویت واقعی در سازمان ایجاد می‌کند.
          </DialogContentText>
          <TextField
            autoFocus
            required
            fullWidth
            margin="dense"
            label="توکن دعوت"
            value={acceptToken}
            onChange={(e) => setAcceptToken(e.target.value)}
            sx={{ direction: "ltr" }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAcceptOpen(false)}>انصراف</Button>
          <Button
            variant="contained"
            disabled={!acceptToken.trim() || accept.isPending}
            onClick={handleAccept}
          >
            پذیرش
          </Button>
        </DialogActions>
      </Dialog>

      {/* suspend / reactivate confirmation */}
      <Dialog
        open={Boolean(confirmStatus)}
        onClose={() => setConfirmStatus(null)}
        aria-labelledby="staff-status-title"
      >
        <DialogTitle id="staff-status-title">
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
            color={confirmStatus?.next === "suspended" ? "warning" : "success"}
            disabled={setStatus.isPending}
            onClick={() => {
              setStatus.mutate(
                { memberId: confirmStatus.member.member_id, status: confirmStatus.next },
                {
                  onSuccess: () => {
                    setConfirmStatus(null);
                    setNotice("وضعیت عضو به‌روزرسانی شد.");
                  },
                  onError: (err) => {
                    setConfirmStatus(null);
                    setError(describeError(err));
                  },
                },
              );
            }}
          >
            تأیید
          </Button>
        </DialogActions>
      </Dialog>

      {/* remove confirmation */}
      <Dialog
        open={Boolean(confirmRemove)}
        onClose={() => setConfirmRemove(null)}
        aria-labelledby="staff-remove-title"
      >
        <DialogTitle id="staff-remove-title">حذف عضو از سازمان</DialogTitle>
        <DialogContent>
          <DialogContentText>
            با حذف، دسترسی این عضو بلافاصله قطع و عضویت او پایان می‌یابد
            (سابقه در تاریخچه حفظ می‌شود). این عمل قطعی است. ادامه می‌دهید؟
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmRemove(null)}>انصراف</Button>
          <Button
            variant="contained"
            color="error"
            disabled={remove.isPending}
            onClick={() => {
              remove.mutate(
                { memberId: confirmRemove.member_id },
                {
                  onSuccess: () => {
                    setConfirmRemove(null);
                    setNotice("عضو حذف شد.");
                  },
                  onError: (err) => {
                    setConfirmRemove(null);
                    setError(describeError(err));
                  },
                },
              );
            }}
          >
            حذف قطعی
          </Button>
        </DialogActions>
      </Dialog>

      {/* revoke invite confirmation */}
      <Dialog
        open={Boolean(confirmRevoke)}
        onClose={() => setConfirmRevoke(null)}
        aria-labelledby="invite-revoke-title"
      >
        <DialogTitle id="invite-revoke-title">لغو دعوت</DialogTitle>
        <DialogContent>
          <DialogContentText>
            دعوتِ در انتظارِ «{confirmRevoke?.email}» لغو می‌شود و توکن آن دیگر
            قابل استفاده نخواهد بود. ادامه می‌دهید؟
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmRevoke(null)}>انصراف</Button>
          <Button
            variant="contained"
            color="error"
            disabled={revoke.isPending}
            onClick={() => {
              revoke.mutate(
                { inviteId: confirmRevoke.invite_id },
                {
                  onSuccess: () => {
                    setConfirmRevoke(null);
                    setNotice("دعوت لغو شد.");
                  },
                  onError: (err) => {
                    setConfirmRevoke(null);
                    setError(describeError(err));
                  },
                },
              );
            }}
          >
            لغو دعوت
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
