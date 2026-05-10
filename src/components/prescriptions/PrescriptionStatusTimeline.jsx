import { Paper, Typography } from "@mui/material";

export default function PrescriptionStatusTimeline({ history }) {
  return (
    <Paper className="p-4 rounded-xl border border-gray-100">

      <Typography variant="h6" className="mb-4">
        Status History
      </Typography>

      {history.length === 0 && (
        <Typography color="text.secondary">
          No history available
        </Typography>
      )}

      {history.map((item, index) => (
        <div key={index} className="mb-3">

          <div className="text-sm font-medium">
            {item.status}
          </div>

          <div className="text-xs text-gray-500">
            {new Date(item.date).toLocaleString()}
          </div>

        </div>
      ))}

    </Paper>
  );
}
