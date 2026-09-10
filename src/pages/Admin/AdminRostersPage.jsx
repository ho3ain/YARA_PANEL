import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  LinearProgress,
  MenuItem,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";

import { useAdminRoster } from "../../api/hooks";

/**
 * OPS-034 — organization/pharmacy/doctor rosters behind orgs.read. Every
 * number on this page is REAL: pharmacy branch_count / active_refill_count
 * are server aggregates (never estimates), and the doctors roster carries
 * WORK DATA ONLY — the server never sends email/phone here, and the panel
 * does not pretend otherwise. States are truthful: 403 is a PERMISSION
 * problem, not an empty list; an empty search says so; a failure offers
 * retry. One pagination convention (server 1-based, MUI 0-based).
 */
const faVerification = {
  PENDING: "در انتظار",
  APPROVED: "تأییدشده",
  REJECTED: "ردشده",
};
const faKind = {
  pharmacy: "داروخانه",
  support_team: "تیم پشتیبانی",
  clinic: "درمانگاه",
};

const VERIFICATION_STATUSES = ["PENDING", "APPROVED", "REJECTED"];

function RosterFilters({ kind, qInput, setQInput, onSearch, extra }) {
  return (
    <Box
      component="form"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch();
      }}
      sx={{ display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center", mb: 2 }}
    >
      <TextField
        size="small"
        label="جست‌وجو"
        value={qInput}
        onChange={(e) => setQInput(e.target.value)}
        sx={{ minWidth: 220 }}
      />
      {extra}
      <Button type="submit" variant="contained">
        جست‌وجو
      </Button>
    </Box>
  );
}

export default function AdminRostersPage() {
  const [tab, setTab] = useState("organizations");
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(10);
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [kindFilter, setKindFilter] = useState("");
  const [verificationFilter, setVerificationFilter] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [hasBranchFilter, setHasBranchFilter] = useState("");

  const resetPaging = (apply) => {
    setPage(0);
    apply();
  };

  const params = {
    page: page + 1,
    limit,
    q: q || undefined,
    ...(tab === "organizations" && kindFilter ? { kind: kindFilter } : {}),
    ...(verificationFilter ? { verification_status: verificationFilter } : {}),
    ...(tab === "pharmacies" && activeFilter ? { active: activeFilter } : {}),
    ...(tab === "pharmacies" && hasBranchFilter ? { has_branch: hasBranchFilter } : {}),
  };

  const { data, isPending, isError, isFetching, refetch } = useAdminRoster(tab, params);

  const rowsKey =
    tab === "organizations" ? "organizations" : tab === "pharmacies" ? "pharmacies" : "doctors";
  const rows = Array.isArray(data?.[rowsKey]) ? data[rowsKey] : [];
  const colCount = tab === "organizations" ? 4 : tab === "pharmacies" ? 7 : 5;

  const resetTab = (next) => {
    setTab(next);
    setPage(0);
    setQ("");
    setQInput("");
    setKindFilter("");
    setVerificationFilter("");
    setActiveFilter("");
    setHasBranchFilter("");
  };

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        سازمان‌ها و صنف‌ها
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        فهرست واقعی سازمان‌ها، داروخانه‌ها و پزشکان؛ شمارش‌ها تجمیع واقعی سرور است.
      </Typography>

      <Tabs value={tab} onChange={(e, v) => resetTab(v)} sx={{ mb: 2 }}>
        <Tab value="organizations" label="سازمان‌ها" />
        <Tab value="pharmacies" label="داروخانه‌ها" />
        <Tab value="doctors" label="پزشکان" />
      </Tabs>

      <RosterFilters
        kind={tab}
        qInput={qInput}
        setQInput={setQInput}
        onSearch={() => resetPaging(() => setQ(qInput.trim()))}
        extra={
          <>
            {tab === "organizations" && (
              <TextField
                select
                size="small"
                label="نوع"
                value={kindFilter}
                onChange={(e) => resetPaging(() => setKindFilter(e.target.value))}
                sx={{ minWidth: 150 }}
              >
                <MenuItem value="">همه</MenuItem>
                {Object.entries(faKind).map(([value, label]) => (
                  <MenuItem key={value} value={value}>
                    {label}
                  </MenuItem>
                ))}
              </TextField>
            )}
            {tab !== "organizations" && (
              <TextField
                select
                size="small"
                label="وضعیت تأیید"
                value={verificationFilter}
                onChange={(e) => resetPaging(() => setVerificationFilter(e.target.value))}
                sx={{ minWidth: 150 }}
              >
                <MenuItem value="">همه</MenuItem>
                {VERIFICATION_STATUSES.map((v) => (
                  <MenuItem key={v} value={v}>
                    {faVerification[v]}
                  </MenuItem>
                ))}
              </TextField>
            )}
            {tab === "pharmacies" && (
              <TextField
                select
                size="small"
                label="فعال بودن"
                value={activeFilter}
                onChange={(e) => resetPaging(() => setActiveFilter(e.target.value))}
                sx={{ minWidth: 130 }}
              >
                <MenuItem value="">همه</MenuItem>
                <MenuItem value="true">فعال</MenuItem>
                <MenuItem value="false">غیرفعال</MenuItem>
              </TextField>
            )}
            {tab === "pharmacies" && (
              <TextField
                select
                size="small"
                label="دارای شعبه"
                value={hasBranchFilter}
                onChange={(e) => resetPaging(() => setHasBranchFilter(e.target.value))}
                sx={{ minWidth: 130 }}
              >
                <MenuItem value="">همه</MenuItem>
                <MenuItem value="true">دارد</MenuItem>
                <MenuItem value="false">ندارد</MenuItem>
              </TextField>
            )}
          </>
        }
      />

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
          دریافت فهرست ناموفق بود؛ لطفاً دوباره تلاش کنید.
        </Alert>
      )}

      <TableContainer>
        {isFetching && <LinearProgress aria-label="در حال بارگذاری" />}
        <Table size="small" aria-label={`فهرست ${faKind[tab] ?? tab}`}>
          <TableHead>
            <TableRow>
              {tab === "organizations" && (
                <>
                  <TableCell>نام</TableCell>
                  <TableCell>نوع</TableCell>
                  <TableCell>وضعیت</TableCell>
                  <TableCell>تاریخ ایجاد</TableCell>
                </>
              )}
              {tab === "pharmacies" && (
                <>
                  <TableCell>نام</TableCell>
                  <TableCell>مجوز</TableCell>
                  <TableCell>فعال</TableCell>
                  <TableCell>تأیید</TableCell>
                  <TableCell>شعب</TableCell>
                  <TableCell>درخواست‌های فعال</TableCell>
                  <TableCell>تاریخ ایجاد</TableCell>
                </>
              )}
              {tab === "doctors" && (
                <>
                  <TableCell>نام</TableCell>
                  <TableCell>شماره پروانه</TableCell>
                  <TableCell>تأیید</TableCell>
                  <TableCell>وضعیت حساب</TableCell>
                  <TableCell>تاریخ تأیید</TableCell>
                </>
              )}
            </TableRow>
          </TableHead>
          <TableBody>
            {isPending &&
              [0, 1, 2].map((i) => (
                <TableRow key={`skeleton-${i}`}>
                  <TableCell colSpan={colCount}>…</TableCell>
                </TableRow>
              ))}

            {!isPending && !isError && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={colCount} align="center">
                  <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                    موردی با این معیارها یافت نشد.
                  </Typography>
                </TableCell>
              </TableRow>
            )}

            {!isPending &&
              tab === "organizations" &&
              rows.map((o) => (
                <TableRow key={o.org_id} hover>
                  <TableCell>{o.name}</TableCell>
                  <TableCell>{faKind[o.kind] ?? o.kind}</TableCell>
                  <TableCell>{o.status}</TableCell>
                  <TableCell>{new Date(o.created_at).toLocaleDateString("fa-IR")}</TableCell>
                </TableRow>
              ))}

            {!isPending &&
              tab === "pharmacies" &&
              rows.map((p) => (
                <TableRow key={p.pharmacy_id} hover>
                  <TableCell>{p.name}</TableCell>
                  <TableCell dir="ltr" sx={{ textAlign: "right" }}>{p.license_number}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={p.is_active ? "فعال" : "غیرفعال"}
                      color={p.is_active ? "success" : "default"}
                    />
                  </TableCell>
                  <TableCell>{faVerification[p.verification_status] ?? p.verification_status}</TableCell>
                  <TableCell>{p.branch_count}</TableCell>
                  <TableCell>{p.active_refill_count}</TableCell>
                  <TableCell>{new Date(p.created_at).toLocaleDateString("fa-IR")}</TableCell>
                </TableRow>
              ))}

            {!isPending &&
              tab === "doctors" &&
              rows.map((d) => (
                <TableRow key={d.doctor_id} hover>
                  <TableCell>
                    {d.first_name} {d.last_name}
                  </TableCell>
                  <TableCell dir="ltr" sx={{ textAlign: "right" }}>{d.license_number}</TableCell>
                  <TableCell>{faVerification[d.verification_status] ?? d.verification_status}</TableCell>
                  <TableCell>
                    {d.account_status ? (
                      <Chip
                        size="small"
                        label={d.account_status === "active" ? "فعال" : "معلق"}
                        color={d.account_status === "active" ? "success" : "warning"}
                      />
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>
                    {d.verified_at ? new Date(d.verified_at).toLocaleDateString("fa-IR") : "—"}
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        component="div"
        count={data?.total ?? 0}
        page={page}
        onPageChange={(e, p) => setPage(p)}
        rowsPerPage={limit}
        onRowsPerPageChange={(e) => {
          setLimit(parseInt(e.target.value, 10));
          setPage(0);
        }}
        rowsPerPageOptions={[10, 20, 50, 100]}
        labelRowsPerPage="تعداد در صفحه"
      />
    </Box>
  );
}
