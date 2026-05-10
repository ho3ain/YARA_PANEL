import { Button } from "@mui/material";

export default function PageHeader({ title, actionLabel, onAction }) {
  return (
    <div className="flex items-center justify-between mb-6">

      <h1 className="text-2xl font-semibold">
        {title}
      </h1>

      {actionLabel && (
        <Button
          variant="contained"
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      )}

    </div>
  );
}
