import { useState } from "react";

export default function ConsultationAuditPage() {
  const [entityId, setEntityId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadAudit = async () => {
    if (!entityId) return;
    setLoading(true);
    setError(null);
    try {
      // In production, this would query audit logs
      // For now, show info about audit coverage
    } catch (err) {
      setError("Failed to load audit logs");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "24px" }}>
      <h1>Consultation Audit</h1>
      <p style={{ color: "#6b7280", marginBottom: "24px" }}>
        View audit trail for consultation operations. All sensitive actions are logged.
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
          View Audit by Entity ID
        </label>
        <div style={{ display: "flex", gap: "8px" }}>
          <input
            type="text"
            value={entityId}
            onChange={(e) => setEntityId(e.target.value)}
            placeholder="Enter entity ID (record, message, call, etc.)"
            style={{
              flex: 1,
              padding: "8px 12px",
              border: "1px solid #d1d5db",
              borderRadius: "4px",
            }}
          />
          <button
            onClick={loadAudit}
            disabled={loading || !entityId}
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
        <h2 style={{ marginTop: 0 }}>Audited Operations</h2>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
          <div>
            <h3>Clinical Records</h3>
            <ul>
              <li>clinical_record.created</li>
              <li>clinical_record.updated</li>
              <li>clinical_record.finalized</li>
              <li>clinical_record.amended</li>
              <li>clinical_finding.created</li>
              <li>care_plan.created</li>
            </ul>
          </div>
          <div>
            <h3>Communication</h3>
            <ul>
              <li>message.sent</li>
              <li>conversation.closed</li>
              <li>call.created</li>
              <li>call.started / ended / failed</li>
            </ul>
          </div>
          <div>
            <h3>Continuity</h3>
            <ul>
              <li>referral.created / transitioned</li>
              <li>follow_up.created / transitioned</li>
              <li>consent.granted / revoked</li>
            </ul>
          </div>
          <div>
            <h3>Session & Attachments</h3>
            <ul>
              <li>session.started / ended</li>
              <li>attachment.uploaded</li>
              <li>attachment.downloaded</li>
              <li>attachment.signed_url_generated</li>
            </ul>
          </div>
        </div>
        <p style={{ marginTop: "16px", fontSize: "14px", color: "#6b7280" }}>
          Audit logs are append-only and cannot be modified or deleted.
          All entries include actor, timestamp, and correlation ID.
        </p>
      </div>
    </div>
  );
}
