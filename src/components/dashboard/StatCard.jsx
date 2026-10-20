import { Paper, Typography } from "@mui/material";

/** Token-surface stat card: reads correctly in light and dark modes. */
export default function StatCard({ title, value }) {
  return (
    <Paper elevation={0} sx={{ border: 1, borderColor: "divider", p: 2.5 }}>
      <Typography variant="body2" color="text.secondary">
        {title}
      </Typography>
      <Typography variant="h4" sx={{ mt: 1 }}>
        {value}
      </Typography>
    </Paper>
  );
}
