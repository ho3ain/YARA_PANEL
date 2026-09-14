import { useParams } from "react-router";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import {
  useSendTicketMessage,
  useTicketMessages,
} from "../../api/hooks";

const faDateTime = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
};

/** OPS-047 — the idempotency key of ONE logical send attempt. */
const newSendKey = () => {
  /* eslint-disable no-undef */
  const c = typeof crypto !== "undefined" ? crypto : null;
  /* eslint-enable no-undef */
  return c && typeof c.randomUUID === "function"
    ? c.randomUUID()
    : `k-${Date.now()}-${Math.random()}`;
};

/**
 * OPS-082 — /doctor/messages/:conversationId — one care thread.
 *
 * The thread + messages come from the SAME OPS-046 surface every other
 * conversation uses (no doctor_* client); visibility filtering is
 * server-side (a doctor_patient thread has no INTERNAL rows at all —
 * structurally nothing can be hidden from the patient). Sending rides the
 * OPS-047 idempotent create: the key is per LOGICAL attempt — a failed send
 * can retry with the SAME key (exactly-once), a new message gets a new key.
 */
export default function DoctorThreadPage() {
  const { conversationId } = useParams();
  const messages = useTicketMessages(conversationId);
  const send = useSendTicketMessage(conversationId);

  const items = Array.isArray(messages.data?.items) ? messages.data.items : [];
  // newest-first (backend contract) → display oldest-first
  const ordered = [...items].reverse();

  const submit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const content = String(form.get("content") ?? "").trim();
    if (!content) return;
    const key = newSendKey();
    send.mutate(
      { content, visibility: "CUSTOMER", idempotencyKey: key },
      {
        onSuccess: () => {
          event.currentTarget.reset();
        },
      },
    );
  };

  if (messages.isPending) {
    return (
      <Box sx={{ display: "grid", placeItems: "center", py: 10 }}>
        <CircularProgress aria-label="در حال دریافت پیام‌ها" />
      </Box>
    );
  }

  const status = messages.isError
    ? messages.error?.status ?? messages.error?.response?.status
    : null;
  if (messages.isError) {
    return (
      <Box sx={{ p: { xs: 2, md: 3 } }}>
        <Alert severity={status && status < 500 ? "warning" : "error"}>
          <Typography variant="subtitle1" fontWeight={700}>
            {status === 404
              ? "این گفتگو در دسترس شما نیست"
              : "خطا در دریافت پیام‌ها"}
          </Typography>
          <Typography variant="body2">
            {status === 404
              ? "دسترسی به گفتگو فقط برای طرفین آن و از طریق ارتباط فعال برقرار است."
              : "دوباره تلاش کنید."}
          </Typography>
        </Alert>
        <Button
          variant="contained"
          sx={{ mt: 2 }}
          onClick={() => {
            window.history.back();
          }}
        >
          بازگشت
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 760, mx: "auto" }}>
      <Typography variant="h6" fontWeight={700} gutterBottom>
        گفتگوی مراقبت
      </Typography>

      <Stack spacing={1.5} sx={{ mb: 3, maxHeight: "55vh", overflowY: "auto" }}>
        {ordered.length === 0 ? (
          <Paper sx={{ p: 3, textAlign: "center" }}>
            <Typography variant="body2" color="text.secondary">
              هنوز پیامی رد و بدل نشده است.
            </Typography>
          </Paper>
        ) : (
          ordered.map((message) => {
            const mine = message.author_role === "DOCTOR";
            return (
              <Box
                key={message.message_id}
                sx={{ display: "flex", justifyContent: mine ? "flex-start" : "flex-end" }}
              >
                <Paper
                  sx={{
                    p: 1.5,
                    maxWidth: "78%",
                    bgcolor: mine ? "primary.50" : "grey.100",
                  }}
                >
                  <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>
                    {message.content}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {mine ? "شما" : "بیمار"} · {faDateTime(message.sent_at) ?? ""}
                  </Typography>
                </Paper>
              </Box>
            );
          })
        )}
      </Stack>

      <Box component="form" onSubmit={submit}>
        <TextField
          name="content"
          fullWidth
          multiline
          minRows={2}
          label="پیام شما"
          inputProps={{ maxLength: 5000 }}
          helperText="پیام‌های این گفتگو برای بیمار قابل مشاهده است."
        />
        {send.isError ? (
          <Alert severity="warning" sx={{ mt: 1 }}>
            ارسال پیام ناموفق بود — دوباره دکمه را بزنید (تلاش مجدد همان پیام
            است، پیام تکراری ثبت نمی‌شود).
          </Alert>
        ) : null}
        <Stack direction="row" justifyContent="flex-end" sx={{ mt: 1.5 }}>
          <Button
            type="submit"
            variant="contained"
            disabled={send.isPending}
            startIcon={send.isPending ? <CircularProgress size={18} /> : null}
          >
            ارسال
          </Button>
        </Stack>
      </Box>
    </Box>
  );
}
