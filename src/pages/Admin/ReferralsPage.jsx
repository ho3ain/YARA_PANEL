import { useState } from "react";


export default function ReferralsPage() {
  const [caseId, setCaseId] = useState("");
  const [referralData, setReferralData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadReferrals = async () => {
    if (!caseId) return;
    setLoading(true);
    setError(null);
    try {
      // In production, this would list referrals for a case
      // For now, show info about referral workflow
      setReferralData({
        case_id: caseId,
        message: "Referral listing not implemented in this view. Use API directly.",
      });
    } catch (err) {
      setError("Failed to load referrals");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "24px" }}>
      <h1>Referrals Oversight</h1>
      <p style={{ color: "#6b7280", marginBottom: "24px" }}>
        Monitor referral workflow: creation, consent, transfer, acceptance, completion.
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
          View Referrals by Case ID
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
            onClick={loadReferrals}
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

      {referralData && (
        <div
          style={{
            backgroundColor: "#f9fafb",
            padding: "16px",
            borderRadius: "8px",
            border: "1px solid #e5e7eb",
          }}
        >
          <h2 style={{ marginTop: 0 }}>Referral Information</h2>
          <p>{referralData.message}</p>
          <div style={{ marginTop: "16px" }}>
            <h3>Referral Lifecycle</h3>
            <ol>
              <li>DRAFT — Created by provider</li>
              <li>PENDING_CONSENT — Waiting for patient consent</li>
              <li>READY_FOR_TRANSFER — Consent granted, ready to send</li>
              <li>SENT — Transferred to target provider</li>
              <li>ACCEPTED — Target provider accepted</li>
              <li>COMPLETED — Referral completed</li>
            </ol>
          </div>
        </div>
      )}

      {!referralData && !loading && (
        <div
          style={{
            textAlign: "center",
            padding: "48px",
            color: "#6b7280",
          }}
        >
          <p>No case selected. Enter a case ID to view referral information.</p>
        </div>
      )}
    </div>
  );
}
