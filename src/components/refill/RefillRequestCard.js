import { Card, CardContent, Typography, Button, Stack } from "@mui/material";
import RefillStatusBadge from "./RefillStatusBadge";

export default function RefillRequestCard({
  refill,
  onApprove,
  onReject,
  onFulfill,
}) {
  return (
    <Card sx={{ mb: 2 }}>
      <CardContent>
        <Typography variant="h6">
          Refill #{refill.id}
        </Typography>

        <Typography variant="body2">
          Patient Medication: {refill.patient_medication_id}
        </Typography>

        <Typography variant="body2">
          Created: {new Date(refill.created_at).toLocaleString()}
        </Typography>

        <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
          <RefillStatusBadge status={refill.status} />
        </Stack>

        {refill.status === "PENDING" && (
          <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
            <Button
              variant="contained"
              color="success"
              onClick={() => onApprove(refill)}
            >
              Approve
            </Button>

            <Button
              variant="contained"
              color="error"
              onClick={() => onReject(refill)}
            >
              Reject
            </Button>
          </Stack>
        )}

        {refill.status === "APPROVED" && (
          <Button
            sx={{ mt: 2 }}
            variant="contained"
            onClick={() => onFulfill(refill)}
          >
            Mark as Fulfilled
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
