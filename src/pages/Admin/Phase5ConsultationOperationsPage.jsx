import { useState, useEffect } from "react";
import { consultationApi } from "../../api/consultationApi";

export default function Phase5ConsultationOperationsPage() {
  const [, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCaseId, setSelectedCaseId] = useState("");
  const [sessionData, setSessionData] = useState(null);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    setLoading(true);
    setError(null);
    try {
      // In production, this would list active sessions
      // For now, show empty state
      setSessions([]);
    } catch (err) {
      setError("Failed to load sessions");
    } finally {
      setLoading(false);
    }
  };

  const loadSession = async (caseId) => {
    if (!caseId) return;
    setLoading(true);
    try {
      const data = await consultationApi.getSession(caseId);
      setSessionData(data);
    } catch (err) {
      setError("Failed to load session");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "24px" }}>
      <h1>Consultation Operations</h1>
      <p style={{ color: "#6b7280", marginBottom: "24px" }}>
        Monitor session status, conversation state, and call activity.
        Message content is not displayed for privacy.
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
          View Session by Case ID
        </label>
        <div style={{ display: "flex", gap: "8px" }}>
          <input
            type="text"
            value={selectedCaseId}
            onChange={(e) => setSelectedCaseId(e.target.value)}
            placeholder="Enter case ID"
            style={{
              flex: 1,
              padding: "8px 12px",
              border: "1px solid #d1d5db",
              borderRadius: "4px",
            }}
          />
          <button
            onClick={() => loadSession(selectedCaseId)}
            disabled={loading || !selectedCaseId}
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

      {sessionData && (
        <div
          style={{
            backgroundColor: "#f9fafb",
            padding: "16px",
            borderRadius: "8px",
            border: "1px solid #e5e7eb",
          }}
        >
          <h2 style={{ marginTop: 0 }}>Session Details</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <div>
              <strong>Case ID:</strong> {sessionData.case_id}
            </div>
            <div>
              <strong>Status:</strong> {sessionData.status}
            </div>
            <div>
              <strong>Patient:</strong> {sessionData.patient_user_id || "N/A"}
            </div>
            <div>
              <strong>Provider:</strong> {sessionData.assigned_provider_user_id || "N/A"}
            </div>
            <div>
              <strong>Created:</strong>{" "}
              {new Date(sessionData.created_at).toLocaleString()}
            </div>
            <div>
              <strong>Updated:</strong>{" "}
              {new Date(sessionData.updated_at).toLocaleString()}
            </div>
          </div>
        </div>
      )}

      {!sessionData && !loading && (
        <div
          style={{
            textAlign: "center",
            padding: "48px",
            color: "#6b7280",
          }}
        >
          <p>No session selected. Enter a case ID to view session details.</p>
          <p style={{ fontSize: "14px", marginTop: "8px" }}>
            Privacy: Message content and clinical details are not displayed.
            Only operational status is visible.
          </p>
        </div>
      )}
    </div>
  );
}
