import { useState } from "react";
import { consultationApi } from "../../api/consultationApi";

export default function ClinicalRecordsPage() {
  const [recordId, setRecordId] = useState("");
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadRecord = async () => {
    if (!recordId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await consultationApi.getClinicalRecord(recordId);
      setRecord(data);
    } catch (err) {
      setError("Failed to load clinical record. Access may be restricted.");
      setRecord(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "24px" }}>
      <h1>Clinical Records Oversight</h1>
      <p style={{ color: "#6b7280", marginBottom: "24px" }}>
        View clinical record metadata for governance. Clinical content access is
        audited and restricted by role and purpose.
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
          View Record by ID
        </label>
        <div style={{ display: "flex", gap: "8px" }}>
          <input
            type="text"
            value={recordId}
            onChange={(e) => setRecordId(e.target.value)}
            placeholder="Enter record ID"
            style={{
              flex: 1,
              padding: "8px 12px",
              border: "1px solid #d1d5db",
              borderRadius: "4px",
            }}
          />
          <button
            onClick={loadRecord}
            disabled={loading || !recordId}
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
        <p style={{ fontSize: "12px", color: "#6b7280", marginTop: "8px" }}>
          Note: Access to clinical content is logged in audit trail.
          Admin role alone does not grant unrestricted clinical access.
        </p>
      </div>

      {record && (
        <div
          style={{
            backgroundColor: "#f9fafb",
            padding: "16px",
            borderRadius: "8px",
            border: "1px solid #e5e7eb",
          }}
        >
          <h2 style={{ marginTop: 0 }}>Record Metadata</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <div>
              <strong>Record ID:</strong> {record.record_id}
            </div>
            <div>
              <strong>Status:</strong> {record.status}
            </div>
            <div>
              <strong>Version:</strong> {record.version}
            </div>
            <div>
              <strong>Author Role:</strong> {record.author_role}
            </div>
            <div>
              <strong>Service Case:</strong> {record.service_case_id}
            </div>
            <div>
              <strong>Created:</strong>{" "}
              {new Date(record.created_at).toLocaleString()}
            </div>
            {record.finalized_at && (
              <div>
                <strong>Finalized:</strong>{" "}
                {new Date(record.finalized_at).toLocaleString()}
              </div>
            )}
          </div>
          <p style={{ marginTop: "16px", fontSize: "14px", color: "#6b7280" }}>
            Clinical content is not displayed in this view for privacy.
            Use the APP to view full record details with proper authorization.
          </p>
        </div>
      )}

      {!record && !loading && (
        <div
          style={{
            textAlign: "center",
            padding: "48px",
            color: "#6b7280",
          }}
        >
          <p>No record selected. Enter a record ID to view metadata.</p>
        </div>
      )}
    </div>
  );
}
