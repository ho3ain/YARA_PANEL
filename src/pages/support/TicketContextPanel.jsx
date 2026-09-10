import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Divider,
  List,
  ListItem,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";

import { useCustomerContext } from "../../api/hooks";

/**
 * OPS-053 — the customer context panel (minimum-necessary, OPS-045).
 *
 * Truthfulness and privacy rules implemented here:
 *  - the request uses the EXACT contract reason `access_reason=ticket_id`
 *    (the backend rejects anything else; there is no free-form reason box);
 *  - L0 (account) + L1 (product_state) render from the REAL response;
 *  - L2 (care_summary) NEVER displays just because the ticket exists — it
 *    sits behind an explicit «نمایش» with the disclosure «دلیل: تیکت #<id>»,
 *    and «این مشاهده ثبت شد» appears ONLY after the request that delivered
 *    the care data has actually succeeded (the backend audited that access —
 *    support.context.view with returned field KEYS only; the panel creates
 *    no fake audit records);
 *  - ONLY the allow-listed projection fields are rendered. If the server
 *    ever sent anything else (measurements/symptoms/notes/diagnoses), this
 *    panel structurally cannot display it — the whitelist below is the
 *    complete render surface;
 *  - 403 is «مجاز نیستید» — never empty cards, never zero-values
 *    (cross-org, missing permission and closed-ticket denials all land here,
 *    exactly as the backend answered).
 */

const faAdherenceBand = {
  good: "خوب",
  medium: "متوسط",
  low: "کم",
};

/** The complete render surface — field keys the contract actually returns. */
function AccountBlock({ account }) {
  return (
    <List dense disablePadding>
      <ContextRow label="ایمیل (پوشانده‌شده)" value={account.masked_email} ltr />
      <ContextRow label="نقش" value={account.role} />
      <ContextRow label="وضعیت حساب" value={account.account_status} />
      <ContextRow
        label="عضو از"
        value={
          account.member_since
            ? new Date(account.member_since).toLocaleDateString("fa-IR")
            : null
        }
      />
      <ContextRow
        label="پروندهٔ بیمار"
        value={account.has_patient_profile ? "دارد" : "ندارد"}
      />
    </List>
  );
}

function ProductStateBlock({ productState }) {
  return (
    <List dense disablePadding>
      <ContextRow
        label="داروهای فعال"
        value={String(productState.active_medication_count ?? 0)}
      />
      <ContextRow
        label="طرح درمان فعال"
        value={productState.active_plan_flag ? "دارد" : "ندارد"}
      />
    </List>
  );
}

function CareSummaryBlock({ care }) {
  return (
    <List dense disablePadding>
      <ContextRow
        label="نام داروهای فعال"
        value={
          Array.isArray(care.active_medication_names) &&
          care.active_medication_names.length > 0
            ? care.active_medication_names.join("، ")
            : "ثبت‌نشده"
        }
      />
      <ContextRow
        label="طرح درمان فعال"
        value={care.active_plan_flag ? "دارد" : "ندارد"}
      />
      <ContextRow
        label="الگوی پایبندی (۱۴ روز)"
        value={
          care.adherence_band
            ? (faAdherenceBand[care.adherence_band] ?? care.adherence_band)
            : "بدون داده"
        }
      />
      <ContextRow
        label="رویدادهای فنی اخیر"
        value={
          Array.isArray(care.recent_technical_events) &&
          care.recent_technical_events.length > 0
            ? `${care.recent_technical_events.length} رویداد`
            : "بدون رویداد"
        }
      />
    </List>
  );
}

function ContextRow({ label, value, ltr = false }) {
  return (
    <ListItem disableGutters disablePadding sx={{ py: 0.25 }}>
      <Stack
        direction="row"
        justifyContent="space-between"
        sx={{ width: "100%", gap: 1 }}
      >
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="body2" sx={ltr ? { direction: "ltr" } : undefined}>
          {value === null || value === undefined || value === "" ? "—" : value}
        </Typography>
      </Stack>
    </ListItem>
  );
}

export default function TicketContextPanel({ ticketId }) {
  const context = useCustomerContext(ticketId);
  const [careRevealed, setCareRevealed] = useState(false);

  if (context.isPending) {
    return (
      <Box component="section" aria-label="زمینهٔ مشتری">
        <Typography variant="subtitle2" fontWeight={700} gutterBottom>
          زمینهٔ مشتری
        </Typography>
        <Stack spacing={1}>
          <Skeleton variant="rectangular" height={64} />
          <Skeleton variant="rectangular" height={40} />
        </Stack>
      </Box>
    );
  }

  if (context.isError) {
    if (context.error?.status === 403) {
      return (
        <Box component="section" aria-label="زمینهٔ مشتری">
          <Typography variant="subtitle2" fontWeight={700} gutterBottom>
            زمینهٔ مشتری
          </Typography>
          <Alert severity="warning" role="alert">
            مجاز نیستید
            {context.error?.code === "SUPPORT_TICKET_CLOSED"
              ? " — زمینهٔ تیکت‌های بسته در دسترس نیست."
              : " — نمایش زمینهٔ مشتری نیازمند مجوز است."}
          </Alert>
        </Box>
      );
    }
    return (
      <Box component="section" aria-label="زمینهٔ مشتری">
        <Typography variant="subtitle2" fontWeight={700} gutterBottom>
          زمینهٔ مشتری
        </Typography>
        <Alert
          severity="error"
          role="alert"
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => context.refetch()}
            >
              تلاش مجدد
            </Button>
          }
        >
          دریافت زمینهٔ مشتری ناموفق بود.
        </Alert>
      </Box>
    );
  }

  const data = context.data ?? {};
  const care = typeof data.care_summary === "object" ? data.care_summary : null;

  return (
    <Box component="section" aria-label="زمینهٔ مشتری">
      <Typography variant="subtitle2" fontWeight={700} gutterBottom>
        زمینهٔ مشتری
      </Typography>
      <Stack spacing={1.5}>
        <Box>
          <Typography variant="caption" color="text.secondary">
            حساب
          </Typography>
          <AccountBlock account={data.account ?? {}} />
        </Box>
        <Divider />
        <Box>
          <Typography variant="caption" color="text.secondary">
            وضعیت محصول
          </Typography>
          <ProductStateBlock productState={data.product_state ?? {}} />
        </Box>

        {care && !careRevealed && (
          <>
            <Divider />
            <Box>
              <Typography variant="body2" color="text.secondary">
                نمایش خلاصهٔ مراقبت نیازمند اقدام صریح شماست و همین مشاهده در
                سامانه ثبت می‌شود.
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block">
                دلیل: تیکت #{ticketId.slice(0, 8)}
              </Typography>
              <Button
                size="small"
                variant="outlined"
                sx={{ mt: 1 }}
                onClick={() => setCareRevealed(true)}
              >
                نمایش
              </Button>
            </Box>
          </>
        )}

        {care && careRevealed && (
          <>
            <Divider />
            {/* Shown ONLY after the delivering request succeeded — the
                backend has already audited this access at that point. */}
            <Alert severity="info">این مشاهده ثبت شد</Alert>
            <Box>
              <Typography variant="caption" color="text.secondary">
                خلاصهٔ مراقبت
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block">
                دلیل: تیکت #{ticketId.slice(0, 8)}
              </Typography>
              <CareSummaryBlock care={care} />
            </Box>
          </>
        )}
      </Stack>
    </Box>
  );
}
