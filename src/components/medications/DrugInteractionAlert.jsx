import { Alert, AlertTitle, Typography, Stack } from "@mui/material";

export default function DrugInteractionAlert({ interactions }) {
  if (!interactions || interactions.length === 0) return null;

  return (
    <Alert severity="warning" className="mb-4">

      <AlertTitle>Potential Drug Interaction</AlertTitle>

      <Stack spacing={1}>

        {interactions.map((item) => {

          const medA = item.medication_a?.name || item.medication_a_id;
          const medB = item.medication_b?.name || item.medication_b_id;

          return (
            <Typography key={item.id} variant="body2">
              ⚠ Interaction between <strong>{medA}</strong> and <strong>{medB}</strong>
            </Typography>
          );
        })}

      </Stack>

    </Alert>
  );
}
