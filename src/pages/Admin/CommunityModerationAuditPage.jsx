import { useEffect, useState } from "react";
import { communityApi } from "../../api/communityApi";

export default function CommunityModerationAuditPage() {
  const [tab, setTab] = useState("ACTIONS");
  const [actions, setActions] = useState([]);
  const [appeals, setAppeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      if (tab === "ACTIONS") {
        const res = await communityApi.listModerationActions({ limit: 50 });
        setActions(res.data?.data?.items || res.data?.items || []);
      } else {
        const res = await communityApi.listAppeals({ limit: 50 });
        setAppeals(res.data?.data?.items || res.data?.items || []);
      }
    } catch (err) {
      setError("Failed to load moderation history.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [tab]);

  const handleReviewAppeal = async (appealId, decision) => {
    try {
      await communityApi.reviewAppeal(appealId, {
        decision,
        decision_reason: `Appeal ${decision.toLowerCase()} by clinical moderation committee`,
      });
      await loadData();
    } catch (err) {
      setError("Failed to resolve appeal.");
    }
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1200px" }}>
      <h1>Community Moderation & Appeals Oversight</h1>
      <p style={{ color: "#6b7280", marginBottom: "24px" }}>
        Full audit log of sanctions, warnings, content removals, and member appeals.
      </p>

      {error && (
        <div style={{ backgroundColor: "#fee2e2", padding: "12px", borderRadius: "8px", marginBottom: "16px" }}>
          <span style={{ color: "#991b1b" }}>{error}</span>
        </div>
      )}

      {/* Tab Selector */}
      <div style={{ display: "flex", gap: "8px", borderBottom: "1px solid #e5e7eb", marginBottom: "20px" }}>
        <button
          onClick={() => setTab("ACTIONS")}
          style={{
            padding: "8px 16px",
            border: "none",
            borderBottom: tab === "ACTIONS" ? "2px solid #0284c7" : "none",
            backgroundColor: "transparent",
            color: tab === "ACTIONS" ? "#0284c7" : "#4b5563",
            fontWeight: tab === "ACTIONS" ? "bold" : "normal",
            cursor: "pointer",
          }}
        >
          Moderation Actions Log
        </button>
        <button
          onClick={() => setTab("APPEALS")}
          style={{
            padding: "8px 16px",
            border: "none",
            borderBottom: tab === "APPEALS" ? "2px solid #0284c7" : "none",
            backgroundColor: "transparent",
            color: tab === "APPEALS" ? "#0284c7" : "#4b5563",
            fontWeight: tab === "APPEALS" ? "bold" : "normal",
            cursor: "pointer",
          }}
        >
          Appeals Queue
        </button>
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : tab === "ACTIONS" ? (
        actions.length === 0 ? (
          <p style={{ color: "#6b7280" }}>No moderation actions logged yet.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", backgroundColor: "white", borderRadius: "8px", overflow: "hidden" }}>
            <thead>
              <tr style={{ backgroundColor: "#f9fafb", borderBottom: "1px solid #e5e7eb", textAlign: "left" }}>
                <th style={{ padding: "12px 16px" }}>Action Type</th>
                <th style={{ padding: "12px 16px" }}>Target</th>
                <th style={{ padding: "12px 16px" }}>Reason</th>
                <th style={{ padding: "12px 16px" }}>Community</th>
                <th style={{ padding: "12px 16px" }}>Date</th>
              </tr>
            </thead>
            <tbody>
              {actions.map((a) => (
                <tr key={a.action_id} style={{ borderBottom: "1px solid #e5e7eb" }}>
                  <td style={{ padding: "12px 16px" }}>
                    <span style={{ fontWeight: "bold", color: "#dc2626" }}>{a.action_type}</span>
                  </td>
                  <td style={{ padding: "12px 16px" }}>{a.target_type}</td>
                  <td style={{ padding: "12px 16px" }}>{a.reason}</td>
                  <td style={{ padding: "12px 16px" }}>{a.community_name || a.community_id}</td>
                  <td style={{ padding: "12px 16px", color: "#6b7280", fontSize: "13px" }}>
                    {new Date(a.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      ) : appeals.length === 0 ? (
        <p style={{ color: "#6b7280" }}>No appeals pending.</p>
      ) : (
        <div style={{ display: "grid", gap: "16px" }}>
          {appeals.map((ap) => (
            <div
              key={ap.appeal_id}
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
                <h4 style={{ margin: "0 0 4px 0" }}>Appeal for: {ap.action_type}</h4>
                <p style={{ margin: "0 0 8px 0", color: "#4b5563" }}>Reason: {ap.reason}</p>
                <span style={{ fontSize: "12px", color: "#6b7280" }}>Status: {ap.status} • Community: {ap.community_name}</span>
              </div>
              {ap.status === "SUBMITTED" || ap.status === "UNDER_REVIEW" ? (
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    onClick={() => handleReviewAppeal(ap.appeal_id, "ACCEPTED")}
                    style={{ backgroundColor: "#16a34a", color: "white", border: "none", padding: "6px 12px", borderRadius: "4px", cursor: "pointer", fontSize: "13px" }}
                  >
                    Accept Appeal
                  </button>
                  <button
                    onClick={() => handleReviewAppeal(ap.appeal_id, "REJECTED")}
                    style={{ backgroundColor: "#dc2626", color: "white", border: "none", padding: "6px 12px", borderRadius: "4px", cursor: "pointer", fontSize: "13px" }}
                  >
                    Reject Appeal
                  </button>
                </div>
              ) : (
                <span style={{ padding: "4px 8px", backgroundColor: "#f3f4f6", borderRadius: "4px", fontSize: "12px", fontWeight: "bold" }}>
                  {ap.status}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
