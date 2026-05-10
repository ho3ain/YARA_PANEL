import { Card, CardContent } from "@mui/material";

export default function AppCard({ title, children }) {
  return (
    <Card className="shadow-sm">
      <CardContent>

        {title && (
          <h2 className="text-lg font-semibold mb-4">
            {title}
          </h2>
        )}

        {children}

      </CardContent>
    </Card>
  );
}
