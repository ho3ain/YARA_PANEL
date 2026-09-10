import { useState } from "react";
import { Alert, Button, CircularProgress, Container, Tabs, Tab, Typography } from "@mui/material";

import {
  usePharmacistRefills,
  useRefillLifecycleMutation,
} from "../../api/hooks";

import RefillRequestCard from "../../components/refill/RefillRequestCard";

const statuses = ["ALL", "PENDING", "APPROVED", "REJECTED", "FULFILLED"];

/**
 * The workspace refill queue (OPS-024 React Query). Lifecycle actions are
 * normal mutations followed by cache invalidation — no optimistic updates,
 * no fabricated success: the list shows the server's truth after each
 * transition (OPS-008 atomic state machine on the backend).
 */
export default function RefillRequestsPage() {
  const [status, setStatus] = useState("ALL");

  const { data: refills, isPending, isError, refetch } = usePharmacistRefills(status);
  const lifecycle = useRefillLifecycleMutation();

  const refillList = Array.isArray(refills) ? refills : [];

  const runAction = (action) => async (refill) => {
    await lifecycle.mutateAsync({ action, id: refill.id });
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
        {isPending && (
          <div style={{ display: "flex", justifyContent: "center", py: 6 }}>
            <CircularProgress aria-label="در حال دریافت درخواست‌ها" />
          </div>
        )}

        {isError && (
          <Alert
            severity="error"
            sx={{ mb: 2 }}
            action={
              <Button color="inherit" size="small" onClick={() => refetch()}>
                تلاش مجدد
              </Button>
            }
          >
            دریافت درخواست‌های تمدید ناموفق بود؛ لطفاً دوباره تلاش کنید.
          </Alert>
        )}

        {!isPending && !isError && refillList.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            درخواستی در این وضعیت ثبت نشده است.
          </Typography>
        )}

        {!isPending &&
          refillList.map((r) => (
            <RefillRequestCard
              key={r.id}
              refill={r}
              onApprove={runAction("approve")}
              onReject={runAction("reject")}
              onFulfill={runAction("fulfill")}
            />
          ))}
      </div>
    </Container>
  );
}
