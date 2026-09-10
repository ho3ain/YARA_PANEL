import { Alert, Paper, Typography } from "@mui/material";

import { useAuth } from "../../context/AuthContext";
import { workspacesForRole } from "../../auth/access";

/**
 * Honest landing for workspaces whose features belong to LATER roadmap
 * phases (admin → Phase 3, support → Phase 4/5, doctor → Phase 8). The page
 * states exactly that — no decorative navigation, no placeholder KPIs.
 */
export default function WorkspaceLanding({ workspaceLabel, phaseNote }) {
  const { user } = useAuth();
  const allowed = workspacesForRole(user?.role);
  const others = allowed.filter((w) => !w.path.startsWith("/" + (workspaceLabel.key ?? "")));

  return (
    <Paper sx={{ p: 4, maxWidth: 720 }}>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        {workspaceLabel.label}
      </Typography>

      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        کاربر: {user?.email ?? "نامشخص"} — نقش: {user?.role ?? "نامشخص"}
      </Typography>

      <Alert severity="info">
        {phaseNote ??
          "قابلیت‌های این فضای کاری هنوز در فازهای بعدی نقشهٔ راه ساخته می‌شوند؛ به‌جای نمایش امکانات ساختگی، این صفحه صادقانه خالی نگه داشته شده است."}
      </Alert>

      {others.length > 0 && (
        <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: "block" }}>
          فضاهای کاری مجاز شما: {others.map((w) => w.label).join("، ")}
        </Typography>
      )}
    </Paper>
  );
}
