import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Chip,
  LinearProgress,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

import { useAuth } from "../../context/AuthContext";
import {
  useSupportCategories,
  useSupportTickets,
} from "../../api/hooks";
import {
  SUPPORT_SORT_ORDERS,
  SUPPORT_TICKET_PRIORITIES,
  SUPPORT_TICKET_STATUSES,
  SUPPORT_TICKETS_MAX_LIMIT,
  buildTicketListParams,
} from "../../api/supportApi";

/**
 * OPS-051 — the Support Inbox (OPS-043 contract, `GET /support/tickets`).
 *
 * Everything on this page is SERVER-driven: scope is derived by the backend
 * (the viewer's active support-team orgs + their own tickets), filters only
 * narrow, pagination is 1-based server-side, and the view state lives in the
 * URL so refresh/back-forward is deterministic (no localStorage, no second
 * state architecture).
 *
 * Truthfulness rules:
 *  - only real list fields are rendered (subject/status/priority/category_id/
 *    assignee_id/escalated/created_at/updated_at) — there is no customer-name
 *    column because the contract carries none, and no SLA/overdue anywhere
 *    because no SLA contract exists;
 *  - a failed request is an error state with retry, NEVER an empty list;
 *    403 is its own forbidden state, NEVER "zero tickets";
 *  - the category filter offers only the REAL enabled categories
 *    (`GET /support/categories`); an id outside that list is shown as the
 *    raw uuid, not renamed;
 *  - every filter change is exactly ONE new request (the params object is
 *    the whole react-query key).
 */

const faStatus = {
  NEW: "جدید",
  OPEN: "باز",
  IN_PROGRESS: "در حال بررسی",
  WAITING_USER: "در انتظار کاربر",
  RESOLVED: "حل‌شده",
  CLOSED: "بسته",
};

const faPriority = {
  LOW: "کم",
  NORMAL: "معمولی",
  HIGH: "زیاد",
  URGENT: "فوری",
};

const priorityColor = {
  LOW: "default",
  NORMAL: "default",
  HIGH: "warning",
  URGENT: "error",
};

const faSort = {
  updated_desc: "آخرین به‌روزرسانی (جدید)",
  updated_asc: "آخرین به‌روزرسانی (قدیم)",
  created_desc: "تاریخ ایجاد (جدید)",
  created_asc: "تاریخ ایجاد (قدیم)",
};

const faAssignee = {
  me: "تخصیص‌یافته به من",
  none: "تخصیص‌نیافته",
};

const STATUS_COLOR = {
  NEW: "info",
  OPEN: "primary",
  IN_PROGRESS: "secondary",
  WAITING_USER: "warning",
  RESOLVED: "success",
  CLOSED: "default",
};

const COLUMNS = 7;

/**
 * A labelled filter Select (FormControl + InputLabel = real accessible name;
 * a bare `aria-label` lands on a hidden input and is invisible to keyboards
 * and assistive tech alike).
 */
function FilterSelect({ label, multiple = false, value, onChange, renderValue, minWidth = 150, children }) {
  return (
    <TextField
      select
      size="small"
      label={label}
      value={value}
      onChange={onChange}
      SelectProps={{
        multiple,
        displayEmpty: Boolean(renderValue),
        renderValue,
      }}
      sx={{ minWidth }}
    >
      {children}
    </TextField>
  );
}

/** URL ⇄ view state (single source: the query string). */
function readView(searchParams) {
  const intOr = (key, fallback) => {
    const raw = parseInt(searchParams.get(key) ?? "", 10);
    return Number.isFinite(raw) && raw > 0 ? raw : fallback;
  };
  const list = (key) =>
    (searchParams.get(key) ?? "")
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);

  return {
    q: searchParams.get("q") ?? "",
    status: list("status").filter((v) => SUPPORT_TICKET_STATUSES.includes(v)),
    priority: list("priority").filter((v) => SUPPORT_TICKET_PRIORITIES.includes(v)),
    category: searchParams.get("category") ?? "",
    assignee: ["me", "none"].includes(searchParams.get("assignee"))
      ? searchParams.get("assignee")
      : "",
    escalated:
      searchParams.get("escalated") === "true"
        ? true
        : searchParams.get("escalated") === "false"
          ? false
          : undefined,
    // inclusive ISO bounds over the REAL updated_at filter
    updatedFrom: searchParams.get("updated_from") ?? "",
    updatedTo: searchParams.get("updated_to") ?? "",
    sort: SUPPORT_SORT_ORDERS.includes(searchParams.get("sort"))
      ? searchParams.get("sort")
      : "updated_desc",
    page: intOr("page", 1),
    limit: Math.min(intOr("limit", 20), SUPPORT_TICKETS_MAX_LIMIT),
  };
}

export default function SupportInboxPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const view = useMemo(() => readView(searchParams), [searchParams]);
  const [qInput, setQInput] = useState(view.q);
  useEffect(() => setQInput(view.q), [view.q]);

  const params = useMemo(
    () =>
      buildTicketListParams({
        q: view.q,
        status: view.status,
        priority: view.priority,
        category: view.category,
        assignee: view.assignee,
        escalated: view.escalated,
        updatedFrom: view.updatedFrom,
        updatedTo: view.updatedTo,
        sort: view.sort,
        page: view.page,
        limit: view.limit,
      }),
    [view],
  );

  const {
    data,
    isPending,
    isFetching,
    isError,
    error,
    refetch,
  } = useSupportTickets(params);
  const categoriesQuery = useSupportCategories();

  const categoryNames = useMemo(() => {
    const map = new Map();
    for (const c of categoriesQuery.data?.items ?? []) map.set(c.id, c.name_fa);
    return map;
  }, [categoriesQuery.data]);

  const rows = data?.items ?? [];
  const isForbidden = isError && error?.status === 403;
  const filtersActive = Boolean(
    view.q ||
      view.status.length ||
      view.priority.length ||
      view.category ||
      view.assignee ||
      view.escalated !== undefined ||
      view.updatedFrom ||
      view.updatedTo,
  );

  /** One URL update per intended change → exactly one new request. */
  const apply = (patch) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(patch)) {
      // NOTE: `false` is a REAL filter value (escalated=false = «بدون ارجاع»)
      // — only undefined/null/'' remove a parameter.
      if (value === undefined || value === null || value === "") {
        next.delete(key);
      } else {
        next.set(key, Array.isArray(value) ? value.join(",") : String(value));
      }
    }
    if (!("page" in patch)) next.set("page", "1");
    setSearchParams(next);
  };

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        صندوق تیکت‌های پشتیبانی
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        فهرست واقعی تیکت‌ها با محدودهٔ دسترسی تعیین‌شده در سرور؛ هیچ فیلتری
        دامنهٔ دسترسی را گسترش نمی‌دهد.
      </Typography>

      {/* Saved views — honest query presets over the REAL assignee filter. */}
      <Box sx={{ display: "flex", gap: 1, mb: 2, flexWrap: "wrap" }}>
        <Chip
          component="button"
          clickable
          label="تیکت‌های من"
          aria-pressed={view.assignee === "me"}
          color={view.assignee === "me" ? "primary" : "default"}
          variant={view.assignee === "me" ? "filled" : "outlined"}
          onClick={() => apply({ assignee: "me" })}
        />
        <Chip
          component="button"
          clickable
          label="تخصیص‌نیافته"
          aria-pressed={view.assignee === "none"}
          color={view.assignee === "none" ? "primary" : "default"}
          variant={view.assignee === "none" ? "filled" : "outlined"}
          onClick={() => apply({ assignee: "none" })}
        />
        {view.assignee ? (
          <Chip
            component="button"
            clickable
            label="همهٔ تیکت‌ها"
            onClick={() => apply({ assignee: "" })}
          />
        ) : null}
      </Box>

      <Box
        component="form"
        onSubmit={(e) => {
          e.preventDefault();
          apply({ q: qInput.trim() });
        }}
        sx={{ display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center", mb: 2 }}
      >
        <TextField
          size="small"
          label="جست‌وجو در موضوع و پیام‌ها"
          value={qInput}
          onChange={(e) => setQInput(e.target.value)}
          inputProps={{ maxLength: 64 }}
          sx={{ minWidth: 240 }}
        />
        <FilterSelect
          label="وضعیت"
          multiple
          value={view.status}
          onChange={(e) => apply({ status: e.target.value })}
          renderValue={(selected) =>
            selected.length ? selected.map((s) => faStatus[s]).join("، ") : "همه"
          }
        >
          {SUPPORT_TICKET_STATUSES.map((s) => (
            <MenuItem key={s} value={s}>
              {faStatus[s]}
            </MenuItem>
          ))}
        </FilterSelect>
        <FilterSelect
          label="اولویت"
          multiple
          value={view.priority}
          onChange={(e) => apply({ priority: e.target.value })}
          renderValue={(selected) =>
            selected.length ? selected.map((p) => faPriority[p]).join("، ") : "همه"
          }
        >
          {SUPPORT_TICKET_PRIORITIES.map((p) => (
            <MenuItem key={p} value={p}>
              {faPriority[p]}
            </MenuItem>
          ))}
        </FilterSelect>
        <FilterSelect
          label="دسته‌بندی"
          value={view.category}
          onChange={(e) => apply({ category: e.target.value })}
          renderValue={(selected) =>
            selected ? (categoryNames.get(selected) ?? selected) : "همه"
          }
          minWidth={160}
        >
          {categoriesQuery.isPending ? (
            <MenuItem disabled>در حال بارگذاری دسته‌ها…</MenuItem>
          ) : (categoriesQuery.data?.items ?? []).length === 0 ? (
            <MenuItem disabled>دسته‌ای ثبت نشده است</MenuItem>
          ) : (
            (categoriesQuery.data?.items ?? []).map((c) => (
              <MenuItem key={c.id} value={c.id}>
                {c.name_fa}
              </MenuItem>
            ))
          )}
        </FilterSelect>
        <FilterSelect
          label="کارشناس"
          value={view.assignee}
          onChange={(e) => apply({ assignee: e.target.value })}
          renderValue={(selected) => faAssignee[selected] ?? "همه"}
        >
          <MenuItem value="">همه</MenuItem>
          <MenuItem value="me">{faAssignee.me}</MenuItem>
          <MenuItem value="none">{faAssignee.none}</MenuItem>
        </FilterSelect>
        <FilterSelect
          label="وضعیت ارجاع"
          value={view.escalated === undefined ? "" : view.escalated ? "true" : "false"}
          onChange={(e) =>
            apply({
              escalated:
                e.target.value === "" ? undefined : e.target.value === "true",
            })
          }
          renderValue={(selected) =>
            selected === "true"
              ? "ارجاع‌شده"
              : selected === "false"
                ? "بدون ارجاع"
                : "همه"
          }
          minWidth={130}
        >
          <MenuItem value="">همه</MenuItem>
          <MenuItem value="true">ارجاع‌شده</MenuItem>
          <MenuItem value="false">بدون ارجاع</MenuItem>
        </FilterSelect>
        <TextField
          size="small"
          type="date"
          label="به‌روزرسانی از"
          value={view.updatedFrom ? view.updatedFrom.slice(0, 10) : ""}
          onChange={(e) =>
            apply({
              updated_from: e.target.value ? `${e.target.value}T00:00:00Z` : "",
            })
          }
          InputLabelProps={{ shrink: true }}
          sx={{ minWidth: 165 }}
        />
        <TextField
          size="small"
          type="date"
          label="تا"
          value={view.updatedTo ? view.updatedTo.slice(0, 10) : ""}
          onChange={(e) =>
            apply({
              updated_to: e.target.value ? `${e.target.value}T23:59:59Z` : "",
            })
          }
          InputLabelProps={{ shrink: true }}
          sx={{ minWidth: 165 }}
        />
        <FilterSelect
          label="ترتیب"
          value={view.sort}
          onChange={(e) => apply({ sort: e.target.value })}
          minWidth={190}
        >
          {SUPPORT_SORT_ORDERS.map((s) => (
            <MenuItem key={s} value={s}>
              {faSort[s]}
            </MenuItem>
          ))}
        </FilterSelect>
        <Button type="submit" variant="contained">
          جست‌وجو
        </Button>
      </Box>

      {isError && !isForbidden && (
        <Alert
          severity="error"
          role="alert"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={() => refetch()}>
              تلاش مجدد
            </Button>
          }
        >
          دریافت فهرست تیکت‌ها ناموفق بود؛ لطفاً دوباره تلاش کنید.
        </Alert>
      )}

      {isForbidden && (
        <Alert severity="warning" role="alert" sx={{ mb: 2 }}>
          مجاز نیستید — دسترسی به صندوق تیکت‌ها نیازمند مجوز پشتیبانی است.
        </Alert>
      )}

      <TableContainer>
        {isFetching && <LinearProgress aria-label="در حال بارگذاری" />}
        <Table size="small" aria-label="صندوق تیکت‌های پشتیبانی">
          <TableHead>
            <TableRow>
              <TableCell>موضوع</TableCell>
              <TableCell>وضعیت</TableCell>
              <TableCell>اولویت</TableCell>
              <TableCell>دسته‌بندی</TableCell>
              <TableCell>کارشناس</TableCell>
              <TableCell>ارجاع</TableCell>
              <TableCell>آخرین به‌روزرسانی</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isPending &&
              [0, 1, 2].map((i) => (
                <TableRow key={`skeleton-${i}`}>
                  <TableCell colSpan={COLUMNS}>…</TableCell>
                </TableRow>
              ))}

            {!isPending && !isError && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={COLUMNS} align="center">
                  <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                    {filtersActive
                      ? "با این معیارها تیکتی یافت نشد."
                      : "هنوز تیکتی ثبت نشده است."}
                  </Typography>
                </TableCell>
              </TableRow>
            )}

            {!isPending &&
              !isError &&
              rows.map((t) => (
                <TableRow key={t.conversation_id} hover>
                  <TableCell>
                    {/* The ONE navigation affordance: a real link to the
                        canonical detail route — rows are not clickable
                        surfaces. */}
                    <Link
                      to={`/support/tickets/${t.conversation_id}`}
                      aria-label={`مشاهدهٔ تیکت ${t.subject}`}
                      style={{ fontWeight: 600 }}
                    >
                      {t.subject}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={faStatus[t.status] ?? t.status}
                      color={STATUS_COLOR[t.status] ?? "default"}
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={faPriority[t.priority] ?? t.priority}
                      color={priorityColor[t.priority] ?? "default"}
                    />
                  </TableCell>
                  <TableCell>
                    {categoryNames.get(t.category_id) ?? (
                      <span dir="ltr">{t.category_id}</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {!t.assignee_id ? (
                      <Chip size="small" label="تخصیص‌نیافته" />
                    ) : t.assignee_id === user?.user_id ? (
                      "من"
                    ) : (
                      <span dir="ltr">{t.assignee_id}</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {t.escalated ? (
                      <Chip size="small" color="error" label="ارجاع‌شده" />
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>
                    {t.updated_at
                      ? new Date(t.updated_at).toLocaleString("fa-IR")
                      : "—"}
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        component="div"
        count={data?.total ?? 0}
        page={view.page - 1}
        onPageChange={(e, zeroBased) => apply({ page: zeroBased + 1 })}
        rowsPerPage={view.limit}
        onRowsPerPageChange={(e) =>
          apply({ limit: parseInt(e.target.value, 10), page: 1 })
        }
        rowsPerPageOptions={[10, 20, 50, 100]}
        labelRowsPerPage="تعداد در صفحه"
      />
    </Box>
  );
}
