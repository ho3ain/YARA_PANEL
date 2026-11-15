import { useEffect, useState } from "react";
import { communityApi } from "../../api/communityApi";

export default function CommunityApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [rejectModal, setRejectModal] = useState({ open: false, communityId: null, reason: "" });

  const loadApplications = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await communityApi.listPendingApplications({ limit: 50 });
      setApplications(res.data?.data?.items || res.data?.items || []);
    } catch (err) {
      setError("Failed to load community applications queue.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
  }, []);

  const handleApprove = async (communityId) => {
    setActionLoading(true);
    try {
      await communityApi.reviewCommunity(communityId, { decision: "APPROVE" });
      await loadApplications();
    } catch (err) {
      setError("Failed to approve community.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectModal.communityId) return;
    setActionLoading(true);
    try {
      await communityApi.reviewCommunity(rejectModal.communityId, {
        decision: "REJECT",
        reason: rejectModal.reason || "Application rejected by governance",
      });
      setRejectModal({ open: false, communityId: null, reason: "" });
      await loadApplications();
    } catch (err) {
      setError("Failed to reject community.");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1200px" }}>
      <h1>Provider Community Applications</h1>
      <p style={{ color: "#6b7280", marginBottom: "24px" }}>
        Review and govern provider community creation requests before publication.
      </p>

      {error && (
        <div style={{ backgroundColor: "#fee2e2", padding: "12px", borderRadius: "8px", marginBottom: "16px" }}>
          <span style={{ color: "#991b1b" }}>{error}</span>
        </div>
      )}

      {loading ? (
        <p>Loading application queue...</p>
      ) : applications.length === 0 ? (
        <div style={{ backgroundColor: "#f9fafb", padding: "32px", borderRadius: "8px", textAlign: "center" }}>
          <p style={{ color: "#6b7280" }}>No pending community applications.</p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: "16px" }}>
          {applications.map((app) => (
            <div
              key={app.community_id}
              style={{
                backgroundColor: "#ffffff",
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
                padding: "20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
              }}
            >
              <div>
                <h3 style={{ margin: "0 0 8px 0" }}>{app.name}</h3>
                <p style={{ margin: "0 0 8px 0", color: "#4b5563" }}>{app.description || "No description provided."}</p>
                <div style={{ display: "flex", gap: "16px", fontSize: "14px", color: "#6b7280" }}>
                  <span>Slug: <code>{app.slug}</code></span>
                  <span>Category: {app.category}</span>
                  <span>Access: {app.access_mode}</span>
                  <span>Submitted: {new Date(app.submitted_at || app.created_at).toLocaleDateString()}</span>
                </div>
              </div>

              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  onClick={() => handleApprove(app.community_id)}
                  disabled={actionLoading}
                  style={{
                    backgroundColor: "#16a34a",
                    color: "white",
                    border: "none",
                    padding: "8px 16px",
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontWeight: "bold",
                  }}
                >
                  Approve
                </button>
                <button
                  onClick={() => setRejectModal({ open: true, communityId: app.community_id, reason: "" })}
                  disabled={actionLoading}
                  style={{
                    backgroundColor: "#dc2626",
                    color: "white",
                    border: "none",
                    padding: "8px 16px",
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontWeight: "bold",
                  }}
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectModal.open && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <div style={{ backgroundColor: "white", padding: "24px", borderRadius: "8px", width: "400px" }}>
            <h3>Reject Application</h3>
            <p style={{ fontSize: "14px", color: "#6b7280" }}>Please specify a reason for rejecting this community request:</p>
            <textarea
              value={rejectModal.reason}
              onChange={(e) => setRejectModal({ ...rejectModal, reason: e.target.value })}
              style={{ width: "100%", height: "80px", marginTop: "8px", padding: "8px", boxSizing: "border-box" }}
              placeholder="e.g. Incomplete guidelines, non-compliant description..."
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "16px" }}>
              <button
                onClick={() => setRejectModal({ open: false, communityId: null, reason: "" })}
                style={{ padding: "8px 16px", border: "1px solid #d1d5db", borderRadius: "6px", cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={actionLoading}
                style={{ backgroundColor: "#dc2626", color: "white", border: "none", padding: "8px 16px", borderRadius: "6px", cursor: "pointer" }}
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
