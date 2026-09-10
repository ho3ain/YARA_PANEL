import { useCallback, useEffect, useState } from "react";
import { Container, Tabs, Tab } from "@mui/material";

import {
  getRefillRequests,
  approveRefill,
  rejectRefill,
  fulfillRefill,
} from "../../api/refillApi";

import RefillRequestCard from "../../components/refill/RefillRequestCard";

const statuses = ["ALL", "PENDING", "APPROVED", "REJECTED", "FULFILLED"];

export default function RefillRequestsPage() {
  const [status, setStatus] = useState("ALL");
  const [refills, setRefills] = useState([]);

  const load = useCallback(async () => {
    const res = await getRefillRequests(
      status === "ALL" ? undefined : status
    );

    setRefills(Array.isArray(res.data) ? res.data : []);
  }, [status]);

  useEffect(() => {
    load();
  }, [status, load]);

  const handleApprove = async (refill) => {
    await approveRefill(refill.id);
    load();
  };

  const handleReject = async (refill) => {
    await rejectRefill(refill.id);
    load();
  };

  const handleFulfill = async (refill) => {
    await fulfillRefill(refill.id);
    load();
  };

  return (
    <Container>
      <h2>Refill Requests</h2>

      <Tabs
        value={status}
        onChange={(e, v) => setStatus(v)}
      >
        {statuses.map((s) => (
          <Tab key={s} value={s} label={s} />
        ))}
      </Tabs>

      <div style={{ marginTop: 20 }}>
        {refills.map((r) => (
          <RefillRequestCard
            key={r.id}
            refill={r}
            onApprove={handleApprove}
            onReject={handleReject}
            onFulfill={handleFulfill}
          />
        ))}
      </div>
    </Container>
  );
}
