import { useEffect, useState } from "react";
import { communityApi } from "../../api/communityApi";

export default function CommunityReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("SUBMITTED");
  const [error, setError] = useState(null);

  const loadReports = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await communityApi.listAllReports({
        status: statusFilter || undefined,
        limit: 50,
      });
      setReports(res.data?.data?.items || res.data?.items || []);
    } catch (err) {
      setError("Failed to load community violation reports.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [statusFilter]);

  const handleResolve = async (reportId, status, resolutionReason) => {
    try {
      await communityApi.resolveReport(reportId, {
        status,
        resolution_reason: resolutionReason,
      });
      await loadReports();
    } catch (err) {
      setError("Failed to resolve report.");
    }
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1200px" }}>
      <h1>Community Violation Reports Queue</h1>
      <p style={{ color: "#6b7280", marginBottom: "24px" }}>
        Platform triage queue for health misinformation, harassment, and policy violations across communities.
      </p>

      {error && (
        <div style={{ backgroundColor: "#fee2e2", padding: "12px", borderRadius: "8px", marginBottom: "16px" }}>
          <span style={{ color: "#991b1b" }}>{error}</span>
        </div>
      )}

      {/* Filter toolbar */}
      <div style={{ display: "flex", gap: "12px", marginBottom: "20px" }}>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #d1d5db" }}
        >
          <option value="">All Reports</option>
          <option value="SUBMITTED">SUBMITTED (Pending)</option>
          <option value="TRIAGED">TRIAGED</option>
          <option value="UNDER_REVIEW">UNDER_REVIEW</option>
          <option value="ACTIONED">ACTIONED</option>
          <option value="REJECTED">REJECTED</option>
          <option value="CLOSED">CLOSED</option>
        </select>
        <button
          onClick={loadReports}
          style={{ padding: "8px 16px", backgroundColor: "#f3f4f6", border: "1px solid #d1d5db", borderRadius: "6px", cursor: "pointer" }}
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <p>Loading reports...</p>
      ) : reports.length === 0 ? (
        <div style={{ backgroundColor: "#f9fafb", padding: "32px", borderRadius: "8px", textAlign: "center" }}>
          <p style={{ color: "#6b7280" }}>No reports found for this filter.</p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: "16px" }}>
          {reports.map((r) => (
            <div
              key={r.report_id}
              style={{
                backgroundColor: "white",
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
                padding: "20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
              }}
            >
              <div>
                <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "8px" }}>
                  <span style={{ fontWeight: "bold", color: "#dc2626" }}>{r.violation_category}</span>
                  <span style={{ fontSize: "12px", color: "#6b7280" }}>• Target: {r.target_type} ({r.target_id})</span>
                  <span style={{ fontSize: "12px", color: "#6b7280" }}>• Community: {r.community_name || r.community_id}</span>
                </div>
                {r.description && <p style={{ margin: "0 0 8px 0", color: "#374151" }}>{r.description}</p>}
                <span style={{ fontSize: "12px", color: "#9ca3af" }}>
                  Reported on {new Date(r.created_at).toLocaleDateString()}
                </span>
              </div>

              {r.status === "SUBMITTED" || r.status === "UNDER_REVIEW" ? (
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    onClick={() => handleResolve(r.report_id, "ACTIONED", "Action taken by governance")}
                    style={{ backgroundColor: "#16a34a", color: "white", border: "none", padding: "6px 12px", borderRadius: "4px", cursor: "pointer", fontSize: "13px" }}
                  >
                    Action & Resolve
                  </button>
                  <button
                    onClick={() => handleResolve(r.report_id, "REJECTED", "No violation found")}
                    style={{ backgroundColor: "#f3f4f6", color: "#374151", border: "1px solid #d1d5db", padding: "6px 12px", borderRadius: "4px", cursor: "pointer", fontSize: "13px" }}
                  >
                    Dismiss
                  </button>
                </div>
              ) : (
                <span style={{ padding: "4px 8px", backgroundColor: "#f3f4f6", borderRadius: "4px", fontSize: "12px", fontWeight: "bold" }}>
                  {r.status}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
