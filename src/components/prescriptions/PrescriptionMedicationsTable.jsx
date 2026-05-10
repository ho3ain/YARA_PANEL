import {
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Typography
} from "@mui/material";

export default function PrescriptionMedicationsTable({ medications }) {
  return (
    <Paper className="rounded-xl border border-gray-100">

      <Typography className="p-4 font-semibold">
        Medications
      </Typography>

      <Table>

        <TableHead>
          <TableRow>
            <TableCell>Medication</TableCell>
            <TableCell>Dosage</TableCell>
            <TableCell>Quantity</TableCell>
            <TableCell>Instruction</TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {medications.map((med, index) => (
            <TableRow key={index}>

              <TableCell>
                {med.medicationName || med.medicationId}
              </TableCell>

              <TableCell>
                {med.dosage}
              </TableCell>

              <TableCell>
                {med.quantity}
              </TableCell>

              <TableCell>
                {med.instruction}
              </TableCell>

            </TableRow>
          ))}
        </TableBody>

      </Table>
    </Paper>
  );
}
