import { Box, Button, Typography } from "@mui/material";
import { Link as RouterLink, useParams } from "react-router-dom";

/**
 * OPS-051 — ROUTE RESERVATION ONLY.
 *
 * The inbox links to the canonical detail path so navigation is real. The
 * detail WORKSPACE itself (thread, composer, allowed_actions, context) is
 * OPS-052 and is deliberately NOT built here — this screen renders no ticket
 * data and calls no endpoint; it only says the truth: the detail view is not
 * available yet, and how to get back to the inbox.
 */
export default function TicketDetailRoute() {
  const { ticketId } = useParams();

  return (
    <Box sx={{ maxWidth: 640, mx: "auto", py: 6, textAlign: "center" }}>
      <Typography variant="h6" fontWeight={700} gutterBottom>
        جزئیات تیکت هنوز در دسترس نیست
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        این صفحه در گام بعدی (OPS-052) تکمیل می‌شود؛ شناسهٔ تیکت:{" "}
        <span dir="ltr">{ticketId}</span>
      </Typography>
      <Button component={RouterLink} to="/support/tickets" variant="outlined">
        بازگشت به صندوق تیکت‌ها
      </Button>
    </Box>
  );
}
