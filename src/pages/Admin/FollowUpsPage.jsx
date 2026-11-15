import { useState } from "react";

export default function FollowUpsPage() {
  const [caseId, setCaseId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadFollowUps = async () => {
    if (!caseId) return;
    setLoading(true);
    setError(null);
    try {
      // In production, this would list follow-ups for a case
      // For now, show info about follow-up workflow
    } catch (err) {
      setError("Failed to load follow-ups");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "24px" }}>
      <h1>Follow-ups Oversight</h1>
      <p style={{ color: "#6b7280", marginBottom: "24px" }}>
        Monitor follow-up workflow: scheduled, pending, completed, cancelled.
      </p>

      {error && (
        <div
          style={{
            backgroundColor: "#fee2e2",
            padding: "12px",
            borderRadius: "8px",
            marginBottom: "16px",
          }}
        >
          <span style={{ color: "#991b1b" }}>{error}</span>
        </div>
      )}

      <div style={{ marginBottom: "24px" }}>
        <label style={{ display: "block", marginBottom: "8px", fontWeight: "bold" }}>
          View Follow-ups by Case ID
        </label>
        <div style={{ display: "flex", gap: "8px" }}>
          <input
            type="text"
            value={caseId}
            onChange={(e) => setCaseId(e.target.value)}
            placeholder="Enter case ID"
            style={{
              flex: 1,
              padding: "8px 12px",
              border: "1px solid #d1d5db",
              borderRadius: "4px",
            }}
          />
          <button
            onClick={loadFollowUps}
            disabled={loading || !caseId}
            style={{
              padding: "8px 16px",
              backgroundColor: "#3b82f6",
              color: "#fff",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
            }}
          >
            {loading ? "Loading..." : "View"}
          </button>
        </div>
      </div>

      <div
        style={{
          backgroundColor: "#f9fafb",
          padding: "16px",
          borderRadius: "8px",
          border: "1px solid #e5e7eb",
        }}
      >
        <h2 style={{ marginTop: 0 }}>Follow-up Types</h2>
        <ul>
          <li>
            <strong>RECOMMENDATION:</strong> Provider recommendation for follow-up
          </li>
          <li>
            <strong>REMINDER:</strong> Reminder for patient to return
          </li>
          <li>
            <strong>STATUS_CHECK:</strong> Check patient status at scheduled time
          </li>
          <li>
            <strong>NEW_CONSULTATION_REQUEST:</strong> Request new consultation
          </li>
          <li>
            <strong>NEW_BOOKING:</strong> Refer to new booking
          </li>
        </ul>
        <p style={{ marginTop: "16px", fontSize: "14px", color: "#6b7280" }}>
          Note: Follow-up does not automatically create a new consultation or booking.
          New clinical interactions must use the standard request/booking flow.
        </p>
      </div>
    </div>
  );
}
