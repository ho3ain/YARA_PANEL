import { Paper, Typography, Stack, Chip } from "@mui/material";

export default function PrescriptionInfoCard({ prescription }) {
  return (
    <Paper className="p-6 rounded-xl border border-gray-100">

      <Typography variant="h6" className="mb-4">
        Patient Information
      </Typography>

      <Stack spacing={1}>
        <Typography>
          <strong>Patient ID:</strong> {prescription.patientId}
        </Typography>

        <Typography>
          <strong>Doctor ID:</strong> {prescription.doctorId}
        </Typography>

        <Typography>
          <strong>Created At:</strong> {new Date(prescription.createdAt).toLocaleString()}
        </Typography>

        <div>
          <Chip
            label={prescription.status}
            color="primary"
            size="small"
          />
        </div>
      </Stack>

    </Paper>
  );
}
