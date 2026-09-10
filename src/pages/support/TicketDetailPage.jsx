import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  LinearProgress,
  MenuItem,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { useAuth } from "../../context/AuthContext";
import {
  useMarkTicketRead,
  useSendTicketMessage,
  useSetTicketAssignee,
  useSetTicketCategory,
  useSetTicketPriority,
  useSetTicketStatus,
  useSupportCategories,
  useSupportTicket,
  useTicketMessages,
} from "../../api/hooks";
import {
  SUPPORT_TICKET_PRIORITIES,
  SUPPORT_TICKET_TRANSITIONS,
} from "../../api/supportApi";
import TicketContextPanel from "./TicketContextPanel";
/**
 * OPS-052 — the Support Ticket Detail workspace on the REAL contracts:
 *   detail    GET  /support/tickets/{id}          (allowed_actions, viewer.scope)
 *   thread    GET  /support/tickets/{id}/messages (before_seq cursor, OPS-046)
 *   send      POST /support/tickets/{id}/messages (Idempotency-Key, OPS-047)
 *   read      PATCH /support/tickets/{id}/read    (per-actor marker, OPS-046)
 *   mutations PATCH …/{priority|category|assignee|status} (OPS-042 machine)
 *
 * Truthfulness rules implemented here:
 *  - ACTIONS come ONLY from the server's allowed_actions — an unavailable
 *    action renders NO control (no disabled dead affordances) and the panel
 *    never attempts a mutation the server has not offered;
 *  - the customer must never see INTERNAL notes — the backend data-access
 *    layer is the authority; the UI additionally labels what it DOES get;
 *  - SYSTEM is never authored client-side (visibility CUSTOMER|INTERNAL
 *    only, and INTERNAL only while allowed_actions carries
 *    add_internal_note); the author role is server-derived;
 *  - sends are CONSERVATIVE: no optimistic append — the message appears
 *    after server confirmation (real conversation_seq) via refetch;
 *  - one Idempotency-Key per LOGICAL send: the same failed submission is
 *    retried with the SAME key; an edited or new submission gets a new key;
 *  - 409 TICKET_CHANGED never overwrites server state — it surfaces the
 *    exact Persian message and refetches the authoritative ticket;
 *  - 403 is a forbidden state, 404 a not-found state — never empty views.
 */

const faStatus = {
  NEW: "جدید",
  OPEN: "باز",
  IN_PROGRESS: "در حال بررسی",
  WAITING_USER: "در انتظار کاربر",
  RESOLVED: "حل‌شده",
  CLOSED: "بسته",
};

const faPriority = {
  LOW: "کم",
  NORMAL: "معمولی",
  HIGH: "زیاد",
  URGENT: "فوری",
};

const faVisibility = {
  CUSTOMER: "پاسخ به مشتری",
  INTERNAL: "یادداشت داخلی",
  SYSTEM: "سیستمی",
};

const faAuthorRole = {
  CUSTOMER: "مشتری",
  AGENT: "کارشناس",
  SUPERVISOR: "سرپرست",
  SYSTEM: "سیستم",
};

const STATUS_COLOR = {
  NEW: "info",
  OPEN: "primary",
  IN_PROGRESS: "secondary",
  WAITING_USER: "warning",
  RESOLVED: "success",
  CLOSED: "default",
};

const THREAD_PAGE_SIZE = 30;
const TICKET_CHANGED_FA =
  "این تیکت تغییر کرده است؛ برای ادامه به‌روزرسانی کنید.";

export default function TicketDetailPage() {
  const { ticketId } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const detail = useSupportTicket(ticketId);
  const thread = useTicketMessages(ticketId, { limit: THREAD_PAGE_SIZE });
  const categoriesQuery = useSupportCategories();

  const ticket = detail.data;
  const actions = useMemo(
    () => new Set(ticket?.allowed_actions ?? []),
    [ticket],
  );

  const [conflict, setConflict] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [confirm, setConfirm] = useState(null); // {title, body, onConfirm}
  const [summaryText, setSummaryText] = useState("");
  const [draft, setDraft] = useState("");
  const [draftVisibility, setDraftVisibility] = useState("CUSTOMER");

  /** OPS-047 — the idempotency lifecycle of ONE logical send attempt. */
  const sendKeyRef = useRef(null); // { key, content, visibility, failed }
  const newSendKey = () => {
    /* eslint-disable no-undef */
    const c = typeof crypto !== "undefined" ? crypto : null;
    /* eslint-enable no-undef */
    return c && typeof c.randomUUID === "function"
      ? c.randomUUID()
      : `k-${Date.now()}-${Math.random()}`;
  };

  const send = useSendTicketMessage(ticketId);
  const markRead = useMarkTicketRead(ticketId);
  const setPriority = useSetTicketPriority(ticketId);
  const setCategory = useSetTicketCategory(ticketId);
  const setAssignee = useSetTicketAssignee(ticketId);
  const setStatus = useSetTicketStatus(ticketId);

  const readMarkedFor = useRef(null);

  // OPS-046 read state: mark THIS ticket read ONCE per successful view —
  // never on every refetch, never from the list, never for a failed load.
  useEffect(() => {
    if (
      detail.isSuccess &&
      ticketId &&
      readMarkedFor.current !== ticketId &&
      !markRead.isPending
    ) {
      readMarkedFor.current = ticketId;
      markRead.mutate();
    }
  }, [detail.isSuccess, ticketId, markRead, ticket]);

  // OPS-050 hand-off: FAQ insertion appends real content to the composer —
  // never auto-sends — then clears the navigation state so refresh does not
  // re-insert.
  useEffect(() => {
    const inserted = location.state?.faqInserted;
    if (inserted?.text && ticketId) {
      setDraft((current) =>
        current ? `${current}\n${inserted.text}` : inserted.text,
      );
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate, ticketId]);

  /** 409 TICKET_CHANGED gets its own recovery banner; everything else a
   * truthful error alert (403 never becomes "no data"). */
  const onMutationError = (error) => {
    if (error?.code === "TICKET_CHANGED") {
      setConflict(true);
    } else {
      setActionError(error);
    }
  };

  const categories = useMemo(
    () => categoriesQuery.data?.items ?? [],
    [categoriesQuery.data],
  );
  const categoryName = useMemo(() => {
    const map = new Map(categories.map((c) => [c.id, c.name_fa]));
    return (id) => map.get(id) ?? null;
  }, [categories]);

  const participants = useMemo(
    () => ticket?.participants ?? [],
    [ticket],
  );
  const participantRole = useMemo(() => {
    const map = new Map(participants.map((p) => [p.user_id, p.role]));
    return (id) => map.get(id) ?? null;
  }, [participants]);

  /** Ascending thread: the backend pages are newest-first. */
  const ascendingMessages = useMemo(() => {
    const pages = thread.data?.pages ?? [];
    return pages.flatMap((p) => [...(p.items ?? [])].reverse());
  }, [thread.data]);

  const loadOlder = () => {
    const scroller = threadScrollRef.current;
    if (scroller) scroller.dataset.prevHeight = String(scroller.scrollHeight);
    thread.fetchNextPage();
  };

  const threadScrollRef = useRef(null);
  // Preserve scroll position when older messages prepend (no jumps).
  useEffect(() => {
    const scroller = threadScrollRef.current;
    if (scroller?.dataset.prevHeight) {
      const prev = Number(scroller.dataset.prevHeight);
      delete scroller.dataset.prevHeight;
      scroller.scrollTop = scroller.scrollHeight - prev;
    }
  }, [thread.data]);

  const onSubmit = (event) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || !ticketId) return;
    // SAME logical submission (same content+visibility, previous attempt
    // failed) → SAME key. Edited/new submission → NEW key.
    const existing = sendKeyRef.current;
    if (
      !existing ||
      !existing.failed ||
      existing.content !== content ||
      existing.visibility !== draftVisibility
    ) {
      sendKeyRef.current = {
        key: newSendKey(),
        content,
        visibility: draftVisibility,
        failed: false,
      };
    }
    send.mutate(
      {
        content,
        visibility: draftVisibility,
        idempotencyKey: sendKeyRef.current.key,
      },
      {
        onSuccess: () => {
          sendKeyRef.current = null;
          setDraft("");
          setConflict(false);
          setActionError(null);
        },
        onError: () => {
          if (sendKeyRef.current) sendKeyRef.current.failed = true;
        },
      },
    );
  };

  if (detail.isPending) {
    return (
      <Box>
        <LinearProgress aria-label="در حال بارگذاری" sx={{ mb: 2 }} />
        <Skeleton variant="rectangular" height={72} sx={{ mb: 2 }} />
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} variant="rectangular" height={56} sx={{ mb: 1 }} />
        ))}
      </Box>
    );
  }

  if (detail.isError) {
    if (detail.error?.status === 403) {
      return (
        <Alert severity="warning" role="alert" sx={{ mt: 2 }}>
          مجاز نیستید — نمایش این تیکت نیازمند مجوز پشتیبانی است.
        </Alert>
      );
    }
    if (detail.error?.status === 404) {
      return (
        <Alert severity="info" role="alert" sx={{ mt: 2 }}>
          این تیکت یافت نشد یا در دسترس شما نیست.
        </Alert>
      );
    }
    return (
      <Alert
        severity="error"
        role="alert"
        sx={{ mt: 2 }}
        action={
          <Button color="inherit" size="small" onClick={() => detail.refetch()}>
            تلاش مجدد
          </Button>
        }
      >
        دریافت تیکت ناموفق بود؛ لطفاً دوباره تلاش کنید.
      </Alert>
    );
  }

  const isStaffViewer = ticket.viewer?.scope === "staff";
  const internalAllowed = actions.has("add_internal_note");
  const nextStatuses = SUPPORT_TICKET_TRANSITIONS[ticket.status] ?? [];
  const refreshAfterConflict = () => {
    setConflict(false);
    detail.refetch();
    thread.refetch();
  };

  return (
    <Box>
      {conflict && (
        <Alert
          severity="warning"
          role="alert"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={refreshAfterConflict}>
              به‌روزرسانی
            </Button>
          }
        >
          {TICKET_CHANGED_FA}
        </Alert>
      )}

      {actionError && (
        <Alert
          severity="error"
          role="alert"
          sx={{ mb: 2 }}
          onClose={() => setActionError(null)}
        >
          {actionError.status === 403
            ? "مجاز نیستید — این تغییر توسط سرور پذیرفته نشد."
            : `انجام تغییر ناموفق بود${actionError.message ? `: ${actionError.message}` : "."}`}
        </Alert>
      )}

      {/* ── Header: real fields + allowed_actions-driven controls ── */}
      <Box sx={{ mb: 2 }}>
        <Typography variant="h5" fontWeight={700} gutterBottom>
          {ticket.subject}
        </Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
          <Chip
            size="small"
            color={STATUS_COLOR[ticket.status] ?? "default"}
            label={faStatus[ticket.status] ?? ticket.status}
          />
          <Chip size="small" label={`اولویت: ${faPriority[ticket.priority] ?? ticket.priority}`} />
          {ticket.escalated ? <Chip size="small" color="error" label="ارجاع‌شده" /> : null}
          <Chip
            size="small"
            label={
              ticket.category_id
                ? `دسته: ${categoryName(ticket.category_id) ?? ticket.category_id}`
                : "بدون دسته"
            }
          />
          <Chip
            size="small"
            label={
              !ticket.assignee_id
                ? "تخصیص‌نیافته"
                : ticket.assignee_id === user?.user_id
                  ? "کارشناس: من"
                  : "تخصیص‌یافته"
            }
          />
        </Stack>
        <Typography variant="caption" color="text.secondary" display="block">
          ایجاد: {new Date(ticket.created_at).toLocaleString("fa-IR")} · آخرین
          به‌روزرسانی: {new Date(ticket.updated_at).toLocaleString("fa-IR")}
        </Typography>
        {isStaffViewer && ticket.resolution_summary ? (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            خلاصهٔ راه‌حل: {ticket.resolution_summary}
          </Typography>
        ) : null}
      </Box>

      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: { xs: "1fr", md: "minmax(0, 2fr) minmax(0, 1fr)" },
          alignItems: "start",
        }}
      >
        {/* ── Thread ── */}
        <Box component="section" aria-label="گفت‌وگوی تیکت">
          {thread.isPending ? (
            <Stack spacing={1}>
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} variant="rectangular" height={56} />
              ))}
            </Stack>
          ) : thread.isError ? (
            <Alert
              severity={thread.error?.status === 403 ? "warning" : "error"}
              role="alert"
              action={
                <Button color="inherit" size="small" onClick={() => thread.refetch()}>
                  تلاش مجدد
                </Button>
              }
            >
              {thread.error?.status === 403
                ? "مجاز نیستید — خواندن گفت‌وگو نیازمند مجوز است."
                : "دریافت پیام‌ها ناموفق بود؛ لطفاً دوباره تلاش کنید."}
            </Alert>
          ) : (
            <Stack spacing={1}>
              {thread.hasNextPage && (
                <Button size="small" onClick={loadOlder} disabled={thread.isFetchingNextPage}>
                  {thread.isFetchingNextPage
                    ? "در حال دریافت…"
                    : "پیام‌های قدیمی‌تر"}
                </Button>
              )}
              <Stack
                spacing={1}
                ref={threadScrollRef}
                sx={{
                  maxHeight: 480,
                  overflowY: "auto",
                  p: 1,
                  bgcolor: "action.hover",
                  borderRadius: 1,
                }}
              >
                {ascendingMessages.length === 0 ? (
                  <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                    هنوز پیامی ثبت نشده است.
                  </Typography>
                ) : (
                  ascendingMessages.map((m) => (
                    <Box
                      key={m.message_id}
                      sx={{
                        p: 1,
                        borderRadius: 1,
                        bgcolor: "background.paper",
                        border: "1px solid",
                        borderColor:
                          m.visibility === "INTERNAL" ? "warning.light" : "divider",
                      }}
                    >
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Typography variant="caption" fontWeight={700}>
                          {faAuthorRole[participantRole(m.sender_id) ?? m.author_role] ??
                            m.author_role}
                        </Typography>
                        <Chip
                          size="small"
                          label={faVisibility[m.visibility] ?? m.visibility}
                          color={
                            m.visibility === "INTERNAL"
                              ? "warning"
                              : m.visibility === "SYSTEM"
                                ? "default"
                                : "info"
                          }
                        />
                        <Typography variant="caption" color="text.secondary">
                          {m.sent_at ? new Date(m.sent_at).toLocaleString("fa-IR") : ""}
                        </Typography>
                      </Stack>
                      <Typography variant="body2" sx={{ whiteSpace: "pre-wrap", mt: 0.5 }}>
                        {m.content}
                      </Typography>
                    </Box>
                  ))
                )}
              </Stack>
            </Stack>
          )}
        </Box>

        <Box component="section" aria-label="ارسال پاسخ">
          {actions.has("reply") && (
            <Box component="form" onSubmit={onSubmit}>
              {internalAllowed && (
                <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
                  <Chip
                    component="button"
                    type="button"
                    clickable
                    aria-pressed={draftVisibility === "CUSTOMER"}
                    color={draftVisibility === "CUSTOMER" ? "primary" : "default"}
                    variant={draftVisibility === "CUSTOMER" ? "filled" : "outlined"}
                    label={faVisibility.CUSTOMER}
                    onClick={() => setDraftVisibility("CUSTOMER")}
                  />
                  <Chip
                    component="button"
                    type="button"
                    clickable
                    aria-pressed={draftVisibility === "INTERNAL"}
                    color={draftVisibility === "INTERNAL" ? "warning" : "default"}
                    variant={draftVisibility === "INTERNAL" ? "filled" : "outlined"}
                    label={faVisibility.INTERNAL}
                    onClick={() => setDraftVisibility("INTERNAL")}
                  />
                </Stack>
              )}
              <TextField
                multiline
                minRows={3}
                fullWidth
                label="متن پاسخ"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                inputProps={{ maxLength: 5000 }}
                helperText={`${draft.length}/۵۰۰۰${send.isPending ? " · در حال ارسال…" : ""}`}
              />
              <Stack direction="row" spacing={1} sx={{ mt: 1 }} alignItems="center">
                <Button
                  type="submit"
                  variant="contained"
                  disabled={!draft.trim() || send.isPending}
                >
                  ارسال
                </Button>
                {send.isPending && <CircularProgress size={20} aria-label="در حال ارسال" />}
              </Stack>
              {send.isError && (
                <Alert severity="error" role="alert" sx={{ mt: 1 }}>
                  ارسال پیام ناموفق بود؛ متن شما حفظ شده است — می‌توانید دوباره
                  تلاش کنید.
                </Alert>
              )}
            </Box>
          )}
        </Box>

        {/* ── Side column: actions (allowed only) + OPS-053 context ── */}
        <Stack spacing={2}>
          <Box component="section" aria-label="اقدامات تیکت">
            <Typography variant="subtitle2" fontWeight={700} gutterBottom>
              اقدامات
            </Typography>
            <Stack spacing={2}>
              {actions.has("change_status") && nextStatuses.length > 0 && (
                <TextField
                  select
                  size="small"
                  label="تغییر وضعیت"
                  value=""
                  onChange={(e) => {
                    const target = e.target.value;
                    if (!target) return;
                    const needsSummary = target === "RESOLVED";
                    const applyStatus = (summary) =>
                      setStatus.mutate(
                        { status: target, resolution_summary: summary },
                        { onError: onMutationError },
                      );
                    if (target === "CLOSED" || needsSummary) {
                      setSummaryText("");
                      setConfirm({
                        title: needsSummary ? "حل این تیکت" : "بستن این تیکت",
                        body: needsSummary
                          ? "برای حل تیکت، خلاصهٔ راه‌حل را وارد کنید."
                          : "بستن تیکت پاسخ جدیدی را مسدود می‌کند. ادامه می‌دهید؟",
                        withSummary: needsSummary,
                        onConfirm: (summary) => applyStatus(summary),
                      });
                    } else {
                      applyStatus(undefined);
                    }
                  }}
                  fullWidth
                >
                  {nextStatuses.map((s) => (
                    <MenuItem key={s} value={s}>
                      {faStatus[s]}
                    </MenuItem>
                  ))}
                </TextField>
              )}
              {actions.has("change_priority") && (
                <TextField
                  select
                  size="small"
                  label="تغییر اولویت"
                  value={ticket.priority}
                  onChange={(e) =>
                    e.target.value &&
                    e.target.value !== ticket.priority &&
                    setPriority.mutate(e.target.value, { onError: onMutationError })
                  }
                  fullWidth
                >
                  {SUPPORT_TICKET_PRIORITIES.map((p) => (
                    <MenuItem key={p} value={p}>
                      {faPriority[p]}
                    </MenuItem>
                  ))}
                </TextField>
              )}
              {actions.has("change_category") && (
                <TextField
                  select
                  size="small"
                  label="انتقال دسته"
                  value={ticket.category_id ?? ""}
                  onChange={(e) =>
                    e.target.value &&
                    e.target.value !== ticket.category_id &&
                    setCategory.mutate(e.target.value, { onError: onMutationError })
                  }
                  fullWidth
                >
                  {categories.length === 0 && (
                    <MenuItem disabled value="">
                      دسته‌ای ثبت نشده است
                    </MenuItem>
                  )}
                  {categories.map((c) => (
                    <MenuItem key={c.id} value={c.id}>
                      {c.name_fa}
                    </MenuItem>
                  ))}
                </TextField>
              )}
              {actions.has("assign") && (
                <Stack direction="row" spacing={1}>
                  {ticket.assignee_id !== user?.user_id && (
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() =>
                        setAssignee.mutate(user.user_id, { onError: onMutationError })
                      }
                    >
                      تخصیص به من
                    </Button>
                  )}
                  {ticket.assignee_id && (
                    <Button
                      size="small"
                      variant="outlined"
                      color="warning"
                      onClick={() =>
                        setAssignee.mutate(null, { onError: onMutationError })
                      }
                    >
                      برداشتن تخصیص
                    </Button>
                  )}
                </Stack>
              )}
              {actions.has("escalate") && !ticket.escalated && (
                <Button
                  size="small"
                  variant="outlined"
                  color="error"
                  onClick={() =>
                    setConfirm({
                      title: "ارجاع به سرپرست",
                      body: "این تیکت برای رسیدگی سرپرست ارجاع می‌شود. ادامه می‌دهید؟",
                      onConfirm: () =>
                        setStatus.mutate(
                          { status: ticket.status, escalated: true },
                          { onError: onMutationError },
                        ),
                    })
                  }
                >
                  ارجاع به سرپرست
                </Button>
              )}
              {actions.has("reopen") && (
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() =>
                    setStatus.mutate(
                      { status: "OPEN" },
                      { onError: onMutationError },
                    )
                  }
                >
                  بازگشایی تیکت
                </Button>
              )}
              {!isStaffViewer && (
                <Typography variant="caption" color="text.secondary">
                  اقدامات این تیکت از سوی سرور تعیین می‌شود.
                </Typography>
              )}
            </Stack>
          </Box>

          {/* OPS-053 — customer context (explicit-reveal, audited). */}
          {isStaffViewer && <TicketContextPanel ticketId={ticketId} />}

          <Box component="section" aria-label="مشارکت‌کنندگان">
            <Typography variant="subtitle2" fontWeight={700} gutterBottom>
              مشارکت‌کنندگان
            </Typography>
            {participants.length === 0 ? (
              <Typography variant="caption" color="text.secondary">
                مشارکتی ثبت نشده است.
              </Typography>
            ) : (
              <Stack spacing={0.5}>
                {participants.map((p) => (
                  <Typography key={`${p.user_id}-${p.role}`} variant="body2">
                    {faAuthorRole[p.role] ?? p.role}
                    {p.user_id === user?.user_id ? " (شما)" : ""}
                  </Typography>
                ))}
              </Stack>
            )}
          </Box>
        </Stack>
      </Box>

      {/* Destructive/meaningful confirmations with a focus-trapping dialog. */}
      <Dialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        aria-labelledby="confirm-title"
      >
        <DialogTitle id="confirm-title">{confirm?.title}</DialogTitle>
        <DialogContent>
          <DialogContentText>{confirm?.body}</DialogContentText>
          {confirm?.withSummary && (
            <ConfirmSummaryField
              value={summaryText}
              onChange={setSummaryText}
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(null)}>انصراف</Button>
          <Button
            variant="contained"
            onClick={() => {
              const summary = summaryText.trim();
              if (confirm?.withSummary && !summary) return;
              confirm?.onConfirm?.(summary);
              setConfirm(null);
            }}
          >
            تأیید
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

/** Bounded resolution-summary input for the RESOLVED confirmation dialog. */
function ConfirmSummaryField({ value, onChange }) {
  return (
    <TextField
      value={value}
      onChange={(e) => onChange(e.target.value)}
      multiline
      minRows={2}
      fullWidth
      margin="normal"
      label="خلاصهٔ راه‌حل (الزامی برای «حل‌شده»)"
      inputProps={{ maxLength: 2000 }}
    />
  );
}
