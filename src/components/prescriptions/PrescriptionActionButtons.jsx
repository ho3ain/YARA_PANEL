import { Paper, Button, Stack } from "@mui/material";
import {
  approveRefill,
  rejectRefill,
  fulfillRefill
} from "../../api/prescriptionApi";

export default function PrescriptionActionButtons({ prescription, refresh }) {

  const approve = async () => {
    await approveRefill(prescription.id);
    refresh();
  };

  const reject = async () => {
    await rejectRefill(prescription.id);
    refresh();
  };

  const confirm = async () => {
    await fulfillRefill(prescription.id);
    refresh();
  };

  return (
    <Paper className="p-4 rounded-xl border border-gray-100">

      <Stack spacing={2}>

        <Button
          variant="contained"
          color="success"
          onClick={approve}
        >
          Approve
        </Button>

        <Button
          variant="contained"
          color="error"
          onClick={reject}
        >
          Reject
        </Button>

        <Button
          variant="outlined"
          onClick={confirm}
        >
          Confirm Dispense
        </Button>

      </Stack>

    </Paper>
  );
}
