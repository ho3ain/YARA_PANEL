import { useEffect, useState } from "react";
import { communityApi } from "../../api/communityApi";

export default function CommunityManagementPage() {
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [error, setError] = useState(null);
  const [suspendModal, setSuspendModal] = useState({ open: false, communityId: null, reason: "" });

  const loadCommunities = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await communityApi.listAllCommunities({
        status: statusFilter || undefined,
        limit: 50,
      });
      setCommunities(res.data?.data?.items || res.data?.items || []);
    } catch (err) {
      setError("Failed to load communities.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCommunities();
  }, [statusFilter]);

  const handleSuspend = async () => {
    if (!suspendModal.communityId || !suspendModal.reason) return;
    try {
      await communityApi.suspendCommunity(suspendModal.communityId, { reason: suspendModal.reason });
      setSuspendModal({ open: false, communityId: null, reason: "" });
      await loadCommunities();
    } catch (err) {
      setError("Failed to suspend community.");
    }
  };

  const handleRestore = async (communityId) => {
    try {
      await communityApi.restoreCommunity(communityId);
      await loadCommunities();
    } catch (err) {
      setError("Failed to restore community.");
    }
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1200px" }}>
      <h1>Community Directory & Governance</h1>
      <p style={{ color: "#6b7280", marginBottom: "24px" }}>
        Platform-wide management, status control, suspensions, and health community oversight.
      </p>

      {error && (
        <div style={{ backgroundColor: "#fee2e2", padding: "12px", borderRadius: "8px", marginBottom: "16px" }}>
          <span style={{ color: "#991b1b" }}>{error}</span>
        </div>
      )}

      {/* Filter Toolbar */}
      <div style={{ display: "flex", gap: "12px", marginBottom: "20px" }}>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #d1d5db" }}
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="PAUSED">PAUSED</option>
          <option value="SUSPENDED">SUSPENDED</option>
          <option value="PENDING_REVIEW">PENDING_REVIEW</option>
          <option value="DRAFT">DRAFT</option>
          <option value="ARCHIVED">ARCHIVED</option>
        </select>
        <button
          onClick={loadCommunities}
          style={{ padding: "8px 16px", backgroundColor: "#f3f4f6", border: "1px solid #d1d5db", borderRadius: "6px", cursor: "pointer" }}
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <p>Loading communities...</p>
      ) : communities.length === 0 ? (
        <div style={{ backgroundColor: "#f9fafb", padding: "32px", borderRadius: "8px", textAlign: "center" }}>
          <p style={{ color: "#6b7280" }}>No communities match the criteria.</p>
        </div>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse", backgroundColor: "white", borderRadius: "8px", overflow: "hidden" }}>
          <thead>
            <tr style={{ backgroundColor: "#f9fafb", borderBottom: "1px solid #e5e7eb", textAlign: "left" }}>
              <th style={{ padding: "12px 16px" }}>Name / Slug</th>
              <th style={{ padding: "12px 16px" }}>Category</th>
              <th style={{ padding: "12px 16px" }}>Status</th>
              <th style={{ padding: "12px 16px" }}>Members</th>
              <th style={{ padding: "12px 16px" }}>Posts</th>
              <th style={{ padding: "12px 16px" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {communities.map((c) => (
              <tr key={c.community_id} style={{ borderBottom: "1px solid #e5e7eb" }}>
                <td style={{ padding: "12px 16px" }}>
                  <strong>{c.name}</strong>
                  <br />
                  <span style={{ fontSize: "12px", color: "#6b7280" }}>{c.slug}</span>
                </td>
                <td style={{ padding: "12px 16px" }}>{c.category}</td>
                <td style={{ padding: "12px 16px" }}>
                  <span
                    style={{
                      padding: "4px 8px",
                      borderRadius: "4px",
                      fontSize: "12px",
                      fontWeight: "bold",
                      backgroundColor:
                        c.status === "ACTIVE"
                          ? "#dcfce7"
                          : c.status === "SUSPENDED"
                          ? "#fee2e2"
                          : "#f3f4f6",
                      color:
                        c.status === "ACTIVE"
                          ? "#15803d"
                          : c.status === "SUSPENDED"
                          ? "#b91c1c"
                          : "#374151",
                    }}
                  >
                    {c.status}
                  </span>
                </td>
                <td style={{ padding: "12px 16px" }}>{c.member_count}</td>
                <td style={{ padding: "12px 16px" }}>{c.post_count}</td>
                <td style={{ padding: "12px 16px" }}>
                  {c.status === "ACTIVE" || c.status === "PAUSED" ? (
                    <button
                      onClick={() => setSuspendModal({ open: true, communityId: c.community_id, reason: "" })}
                      style={{ padding: "4px 8px", backgroundColor: "#fee2e2", color: "#dc2626", border: "1px solid #fca5a5", borderRadius: "4px", cursor: "pointer", fontSize: "12px" }}
                    >
                      Suspend
                    </button>
                  ) : c.status === "SUSPENDED" ? (
                    <button
                      onClick={() => handleRestore(c.community_id)}
                      style={{ padding: "4px 8px", backgroundColor: "#dcfce7", color: "#16a34a", border: "1px solid #86efac", borderRadius: "4px", cursor: "pointer", fontSize: "12px" }}
                    >
                      Restore
                    </button>
                  ) : (
                    <span style={{ color: "#9ca3af", fontSize: "12px" }}>N/A</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Suspend Modal */}
      {suspendModal.open && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.5)", display: "flex", justifyContent: "center", alignItems: "center" }}>
          <div style={{ backgroundColor: "white", padding: "24px", borderRadius: "8px", width: "400px" }}>
            <h3>Suspend Community</h3>
            <p style={{ fontSize: "14px", color: "#6b7280" }}>Specify suspension reason (this action is audited):</p>
            <textarea
              value={suspendModal.reason}
              onChange={(e) => setSuspendModal({ ...suspendModal, reason: e.target.value })}
              style={{ width: "100%", height: "80px", marginTop: "8px", padding: "8px", boxSizing: "border-box" }}
              placeholder="e.g. Unverified medical claims, misconduct..."
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "16px" }}>
              <button
                onClick={() => setSuspendModal({ open: false, communityId: null, reason: "" })}
                style={{ padding: "8px 16px", border: "1px solid #d1d5db", borderRadius: "6px", cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                onClick={handleSuspend}
                disabled={!suspendModal.reason.trim()}
                style={{ backgroundColor: "#dc2626", color: "white", border: "none", padding: "8px 16px", borderRadius: "6px", cursor: "pointer" }}
              >
                Confirm Suspension
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
